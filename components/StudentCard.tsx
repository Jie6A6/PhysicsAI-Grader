import React from 'react';
import { GradingStatus, StudentSubmission } from '../types';

interface StudentCardProps {
  submission: StudentSubmission;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
}

export const StudentCard: React.FC<StudentCardProps> = ({ submission, onClick, onDelete }) => {
  const statusColors = {
    [GradingStatus.IDLE]: 'bg-slate-100 text-slate-600',
    [GradingStatus.PROCESSING]: 'bg-blue-100 text-blue-700 animate-pulse',
    [GradingStatus.COMPLETED]: 'bg-emerald-100 text-emerald-700',
    [GradingStatus.ERROR]: 'bg-red-100 text-red-700',
  };

  const statusLabels = {
    [GradingStatus.IDLE]: '等待批改',
    [GradingStatus.PROCESSING]: 'AI 批改中...',
    [GradingStatus.COMPLETED]: '已完成',
    [GradingStatus.ERROR]: '失败',
  };

  return (
    <div 
      onClick={onClick}
      className={`relative group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col ${submission.status === GradingStatus.COMPLETED ? 'ring-1 ring-emerald-500/20' : ''}`}
    >
      <div className="relative h-40 w-full bg-slate-50 overflow-hidden">
        <img 
          src={submission.previewUrl} 
          alt={`Submission ${submission.id}`} 
          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
        />
        <div className="absolute top-2 right-2">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full shadow-sm ${statusColors[submission.status]}`}>
            {statusLabels[submission.status]}
          </span>
        </div>
      </div>
      
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-lg truncate">
             {submission.id}
          </h3>
          <p className="text-slate-500 text-sm mt-1">
            {submission.status === GradingStatus.COMPLETED && submission.result 
              ? `得分: ${submission.result.totalScore}`
              : '物理作业'
            }
          </p>
        </div>
      </div>

      <button 
        onClick={onDelete}
        className="absolute top-2 left-2 bg-white/90 p-1.5 rounded-full text-red-500 opacity-0 group-hover:opacity-100 hover:bg-red-50 transition-all shadow-sm z-10"
        title="Remove"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
};