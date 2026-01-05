import React from 'react';
import { StudentSubmission, GradingStatus } from '../types';
import { Button } from './Button';

interface DetailModalProps {
  submission: StudentSubmission | null;
  onClose: () => void;
}

export const DetailModal: React.FC<DetailModalProps> = ({ submission, onClose }) => {
  if (!submission) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-800">学号: {submission.id}</h2>
            <p className="text-sm text-slate-500">
              状态: {submission.status === GradingStatus.COMPLETED ? '批改完成' : '查看中'}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          
          {/* Left: Image Viewer */}
          <div className="lg:w-1/2 bg-slate-100 p-4 flex items-center justify-center overflow-auto">
            <img 
              src={submission.previewUrl} 
              alt="Student work" 
              className="max-w-full max-h-full object-contain shadow-lg rounded-md"
            />
          </div>

          {/* Right: Analysis */}
          <div className="lg:w-1/2 overflow-y-auto bg-white p-6 lg:p-8">
            {submission.status === GradingStatus.PROCESSING && (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-4">
                <svg className="animate-spin w-12 h-12 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p>AI 正在努力分析物理作业中...</p>
              </div>
            )}

            {submission.status === GradingStatus.ERROR && (
               <div className="flex flex-col items-center justify-center h-full text-red-500 space-y-2">
                 <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                 </svg>
                 <p>{submission.errorMsg || "发生未知错误"}</p>
               </div>
            )}

            {submission.status === GradingStatus.IDLE && (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <p>该作业尚未批改。请点击主界面的“开始批改”按钮。</p>
              </div>
            )}

            {submission.status === GradingStatus.COMPLETED && submission.result && (
              <div className="space-y-6">
                {/* Score Card */}
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 text-center">
                  <span className="block text-sm font-semibold text-blue-600 uppercase tracking-wide">总得分</span>
                  <span className="block text-5xl font-bold text-blue-900 mt-2">{submission.result.totalScore}</span>
                  <div className="mt-4 pt-4 border-t border-blue-100 text-blue-800 text-left text-sm">
                    <span className="font-bold">老师寄语:</span> {submission.result.summaryComment}
                  </div>
                </div>

                {/* Question Breakdown */}
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                    题目详情
                  </h3>
                  <div className="space-y-4">
                    {submission.result.details.map((item, idx) => (
                      <div key={idx} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:border-blue-300 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded text-sm">
                              {item.questionId}
                            </span>
                            {item.isCorrect ? (
                              <span className="text-emerald-600 flex items-center text-xs font-semibold bg-emerald-50 px-2 py-1 rounded-full">
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>
                                正确
                              </span>
                            ) : (
                              <span className="text-amber-600 flex items-center text-xs font-semibold bg-amber-50 px-2 py-1 rounded-full">
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12"/></svg>
                                需改进
                              </span>
                            )}
                          </div>
                          <span className="text-sm font-medium text-slate-500">
                             得分: <span className="text-slate-900 font-bold">{item.score}</span> / {item.maxScore}
                          </span>
                        </div>
                        <p className="text-slate-600 text-sm leading-relaxed">
                          {item.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>关闭</Button>
          <Button variant="primary" onClick={() => window.print()}>打印报告</Button>
        </div>
      </div>
    </div>
  );
};