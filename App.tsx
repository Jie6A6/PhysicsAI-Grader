import React, { useState, useRef } from 'react';
import { GradingConfig, GradingStatus, StudentSubmission, WorkflowStep, QuestionRule } from './types';
import { analyzeMasterSheet, gradeStudentSubmission } from './services/geminiService';
import { Button } from './components/Button';
import { StudentCard } from './components/StudentCard';
import { DetailModal } from './components/DetailModal';

const App: React.FC = () => {
  // --- State ---
  const [step, setStep] = useState<WorkflowStep>(WorkflowStep.UPLOAD_MASTER);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [config, setConfig] = useState<GradingConfig>({
    masterFile: null,
    masterPreviewUrl: null,
    questions: [],
  });
  
  const [students, setStudents] = useState<StudentSubmission[]>([]);
  const [isGrading, setIsGrading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  
  // Refs
  const masterInputRef = useRef<HTMLInputElement>(null);
  const studentInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers: Step 1 (Upload Master) ---
  const handleMasterUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      
      setConfig(prev => ({ ...prev, masterFile: file, masterPreviewUrl: previewUrl }));
      setIsAnalyzing(true);
      
      try {
        const detectedQuestions = await analyzeMasterSheet(file);
        setConfig(prev => ({ ...prev, questions: detectedQuestions }));
        setStep(WorkflowStep.CONFIGURE_RULES);
      } catch (error) {
        console.error(error);
        alert("识别答题纸失败，请确保图片清晰");
      } finally {
        setIsAnalyzing(false);
      }
    }
    if (masterInputRef.current) masterInputRef.current.value = '';
  };

  // --- Handlers: Step 2 (Configure Rules) ---
  const handleRuleChange = (id: string, field: keyof QuestionRule, value: string | number) => {
    setConfig(prev => ({
      ...prev,
      questions: prev.questions.map(q => q.id === id ? { ...q, [field]: value } : q)
    }));
  };

  const handleProceedToGrading = () => {
    if (config.questions.length === 0) {
      alert("未检测到题目");
      return;
    }
    setStep(WorkflowStep.BATCH_GRADE);
  };

  // --- Handlers: Step 3 (Batch Grading) ---
  const handleStudentUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files) as File[];
      const newSubmissions: StudentSubmission[] = newFiles.map(file => {
        const id = file.name.replace(/\.[^/.]+$/, ""); // Filename as ID
        return {
          id,
          file,
          previewUrl: URL.createObjectURL(file),
          status: GradingStatus.IDLE,
        };
      });
      setStudents(prev => [...prev, ...newSubmissions]);
    }
    if (studentInputRef.current) studentInputRef.current.value = '';
  };

  const removeStudent = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  const startGrading = async () => {
    if (!config.masterFile) return;

    const pendingStudents = students.filter(s => s.status === GradingStatus.IDLE || s.status === GradingStatus.ERROR);
    if (pendingStudents.length === 0) {
      alert("没有需要批改的作业。");
      return;
    }

    setIsGrading(true);

    for (const student of pendingStudents) {
      setStudents(prev => prev.map(s => s.id === student.id ? { ...s, status: GradingStatus.PROCESSING } : s));

      try {
        const result = await gradeStudentSubmission(
          student.file, 
          config.masterFile!, 
          config.questions
        );
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, status: GradingStatus.COMPLETED, result } : s));
      } catch (error) {
        console.error(`Error grading student ${student.id}:`, error);
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, status: GradingStatus.ERROR, errorMsg: "批改失败" } : s));
      }
    }
    setIsGrading(false);
  };

  const selectedStudent = students.find(s => s.id === selectedStudentId) || null;

  // --- Render Steps ---

  const renderStep1 = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white p-12 rounded-2xl shadow-xl border border-slate-100 text-center max-w-2xl w-full">
        <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
        </div>
        <h2 className="text-3xl font-bold text-slate-800 mb-4">第一步：上传标准答案/答题纸</h2>
        <p className="text-slate-500 mb-8 text-lg">
          请上传一张包含正确答案的答题纸图片。AI 将自动识别题目区域，以便您后续设置批改要求。
        </p>
        
        <input 
          type="file" 
          ref={masterInputRef} 
          accept="image/*" 
          className="hidden" 
          onChange={handleMasterUpload} 
        />
        
        <Button 
          variant="primary" 
          className="w-full sm:w-auto text-lg py-4 px-8"
          onClick={() => masterInputRef.current?.click()}
          isLoading={isAnalyzing}
        >
          {isAnalyzing ? "正在识别题目区域..." : "上传标准答案图片"}
        </Button>
        {isAnalyzing && <p className="mt-4 text-sm text-slate-400">正在分析文档结构，请稍候...</p>}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="max-w-6xl mx-auto w-full animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">第二步：设置批改要求</h2>
          <p className="text-slate-500">AI 已识别出以下题目。请在右侧输入针对每道题的具体批改要求（如：“注意单位”、“必须写出公式”）。</p>
        </div>
        <Button variant="primary" onClick={handleProceedToGrading}>
          确认并进入批量批改 &rarr;
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start h-[calc(100vh-200px)]">
        {/* Left: Master Image Preview */}
        <div className="w-full lg:w-1/3 bg-slate-200 rounded-xl overflow-hidden shadow-inner sticky top-8 flex items-center justify-center min-h-[300px]">
          {config.masterPreviewUrl && (
            <img 
              src={config.masterPreviewUrl} 
              alt="Master Sheet" 
              className="max-h-[70vh] w-auto object-contain"
            />
          )}
        </div>

        {/* Right: Rules List */}
        <div className="w-full lg:w-2/3 space-y-4 overflow-y-auto h-full pr-2 pb-20">
          {config.questions.map((q, idx) => (
            <div key={idx} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 hover:border-blue-300 transition-colors">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <span className="bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded-lg text-lg">
                    {q.id}
                  </span>
                  <span className="text-slate-500 font-medium">{q.description}</span>
                </div>
                <div className="flex items-center gap-2">
                   <label className="text-sm text-slate-500">满分:</label>
                   <input 
                      type="number" 
                      className="w-16 border border-slate-300 rounded px-2 py-1 text-center"
                      value={q.maxScore}
                      onChange={(e) => handleRuleChange(q.id, 'maxScore', parseInt(e.target.value) || 0)}
                   />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">老师批改要求 / 提示词:</label>
                <textarea 
                  className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                  placeholder={`例如：步骤正确得一半分，结果错误扣2分...`}
                  value={q.teacherRubric}
                  onChange={(e) => handleRuleChange(q.id, 'teacherRubric', e.target.value)}
                />
              </div>
            </div>
          ))}
          {config.questions.length === 0 && (
            <div className="text-center p-10 text-slate-400">未检测到题目，请尝试重新上传更清晰的图片。</div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="max-w-7xl mx-auto w-full animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            第三步：批量上传与批改
          </h2>
          <p className="text-slate-500">上传学生作业（文件名为学号），AI 将根据您的要求自动批改。</p>
        </div>
        
        <div className="flex gap-3">
          <input
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            ref={studentInputRef}
            onChange={handleStudentUpload}
          />
          <Button variant="secondary" onClick={() => studentInputRef.current?.click()}>
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            添加学生作业
          </Button>
          <Button 
            variant="primary" 
            onClick={startGrading} 
            isLoading={isGrading}
            disabled={students.length === 0}
          >
            开始 AI 批改
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Helper Card for Empty State */}
        {students.length === 0 && (
          <div 
            className="col-span-full border-2 border-dashed border-slate-300 rounded-2xl h-64 flex flex-col items-center justify-center text-slate-400 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
            onClick={() => studentInputRef.current?.click()}
          >
            <p className="text-lg font-medium">还没有上传学生作业</p>
            <p className="text-sm">点击此处批量上传图片</p>
          </div>
        )}

        {students.map((student) => (
          <StudentCard 
            key={student.id} 
            submission={student} 
            onClick={() => setSelectedStudentId(student.id)}
            onDelete={(e) => removeStudent(e, student.id)}
          />
        ))}
      </div>
    </div>
  );

  // --- Main Layout ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="bg-blue-600 p-1.5 rounded-lg text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
             </div>
             <h1 className="text-lg font-bold text-slate-800">PhysicsAI Grader</h1>
          </div>
          
          {/* Progress Steps */}
          <div className="hidden md:flex items-center gap-2">
            {[
              { id: 1, label: '上传答案' },
              { id: 2, label: '设置规则' },
              { id: 3, label: '批量批改' }
            ].map((s, idx) => (
              <div key={s.id} className="flex items-center">
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${step === s.id ? 'bg-blue-100 text-blue-700' : step > s.id ? 'text-emerald-600' : 'text-slate-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === s.id ? 'bg-blue-600 text-white' : step > s.id ? 'bg-emerald-100' : 'bg-slate-200'}`}>
                    {step > s.id ? '✓' : s.id}
                  </span>
                  {s.label}
                </div>
                {idx < 2 && <div className="w-8 h-px bg-slate-300 mx-2" />}
              </div>
            ))}
          </div>

          <div className="w-10"></div> {/* Spacer */}
        </div>
      </header>

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8">
        {step === WorkflowStep.UPLOAD_MASTER && renderStep1()}
        {step === WorkflowStep.CONFIGURE_RULES && renderStep2()}
        {step === WorkflowStep.BATCH_GRADE && renderStep3()}
      </main>

      <DetailModal 
        submission={selectedStudent} 
        onClose={() => setSelectedStudentId(null)} 
      />
    </div>
  );
};

export default App;