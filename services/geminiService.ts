import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GradingResult, QuestionRule } from "../types";

// Helper to convert file to base64
const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64String,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Step 1: Analyze the Master Sheet to identify questions
export const analyzeMasterSheet = async (file: File): Promise<QuestionRule[]> => {
  if (!process.env.API_KEY) throw new Error("API Key not found.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const imagePart = await fileToGenerativePart(file);

  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "Question Identifier (e.g., '1', '2(a)', 'Q3')" },
        description: { type: Type.STRING, description: "Brief description of the question topic (e.g., 'Velocity calculation')" },
        suggestedMaxScore: { type: Type.NUMBER, description: "Suggested maximum score based on complexity" },
      },
      required: ["id", "description", "suggestedMaxScore"],
    },
  };

  const prompt = `
    Analyze this Physics Answer Sheet. 
    Identify all distinct questions or sections that need to be graded.
    For each question found:
    1. Assign a clear ID (like '1', '2', '3').
    2. Provide a very brief description of what the question is about.
    3. Suggest a max score (default to 5 or 10 if unsure).
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview", // Flash is sufficient for structure extraction
    contents: { parts: [imagePart, { text: prompt }] },
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
    },
  });

  if (!response.text) throw new Error("Failed to analyze master sheet");
  
  const rawData = JSON.parse(response.text);
  
  // Map to internal QuestionRule type
  return rawData.map((item: any) => ({
    id: item.id,
    description: item.description,
    maxScore: item.suggestedMaxScore || 5,
    teacherRubric: "", // Empty initially for teacher to fill
  }));
};

// Step 3: Grade Student Submission referencing the Master Sheet
export const gradeStudentSubmission = async (
  studentFile: File,
  masterFile: File,
  rules: QuestionRule[]
): Promise<GradingResult> => {
  if (!process.env.API_KEY) throw new Error("API Key not found.");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const studentImagePart = await fileToGenerativePart(studentFile);
  const masterImagePart = await fileToGenerativePart(masterFile);

  // Define Output Schema
  const analysisItemSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      questionId: { type: Type.STRING },
      isCorrect: { type: Type.BOOLEAN },
      score: { type: Type.NUMBER },
      maxScore: { type: Type.NUMBER },
      comment: { type: Type.STRING },
    },
    required: ["questionId", "isCorrect", "score", "comment"],
  };

  const gradingSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      totalScore: { type: Type.NUMBER },
      summaryComment: { type: Type.STRING },
      details: {
        type: Type.ARRAY,
        items: analysisItemSchema,
      },
    },
    required: ["totalScore", "summaryComment", "details"],
  };

  // Construct a prompt that includes the specific rules provided by the teacher
  const rulesDescription = rules.map(r => 
    `- Question ${r.id} (${r.description}): Max Score ${r.maxScore}. Teacher Requirement: "${r.teacherRubric || 'Grade based on standard physics principles.'}"`
  ).join("\n");

  const prompt = `
    You are an expert Physics Teacher grading a student's answer sheet.
    
    INPUTS:
    - Image 1: The MASTER ANSWER SHEET (contains correct answers and handwritten steps).
    - Image 2: The STUDENT SUBMISSION (to be graded).

    GRADING CONFIGURATION:
    ${rulesDescription}

    INSTRUCTIONS:
    1. For each question listed in the configuration above, locate the corresponding area in both images.
    2. Compare the Student's work (Image 2) against the Master Answer (Image 1).
    3. Apply the "Teacher Requirement" strictly for grading criteria (e.g., if it says check units, deduct for missing units).
    4. Provide a score and a specific, helpful comment for the student.
    5. Calculate the Total Score.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview", // Pro model for multi-image comparison and reasoning
    contents: {
      parts: [masterImagePart, studentImagePart, { text: prompt }],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: gradingSchema,
      thinkingConfig: { thinkingBudget: 2048 },
    },
  });

  if (!response.text) throw new Error("No response from AI");

  return JSON.parse(response.text) as GradingResult;
};