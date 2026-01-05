export interface AnalysisItem {
  questionId: string;
  isCorrect: boolean;
  score: number;
  maxScore: number;
  comment: string;
}

export interface GradingResult {
  totalScore: number;
  summaryComment: string;
  details: AnalysisItem[];
}

export enum GradingStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface StudentSubmission {
  id: string; // Derived from filename
  file: File;
  previewUrl: string;
  status: GradingStatus;
  result?: GradingResult;
  errorMsg?: string;
}

// Configuration for a specific question identified in the master sheet
export interface QuestionRule {
  id: string; // e.g., "Q1", "2.1"
  description?: string; // AI generated description of the zone
  maxScore: number;
  teacherRubric: string; // Manual input from teacher in Step 2
}

export interface GradingConfig {
  masterFile: File | null;
  masterPreviewUrl: string | null;
  questions: QuestionRule[];
}

export enum WorkflowStep {
  UPLOAD_MASTER = 1,
  CONFIGURE_RULES = 2,
  BATCH_GRADE = 3,
}