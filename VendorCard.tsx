
import React from 'react';
import { VendorGroup } from '../types';
import { formatFileSize } from '../utils';

interface VendorCardProps {
  group: VendorGroup;
  onDownloadZip: (group: VendorGroup) => void;
}

export const VendorCard: React.FC<VendorCardProps> = ({ group, onDownloadZip }) => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-all hover:shadow-xl hover:border-indigo-200 group/card">
      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center group-hover/card:bg-indigo-50/30 transition-colors">
        <div className="min-w-0 flex-1">
          <h3 className="font-black text-slate-800 truncate text-sm uppercase tracking-tight" title={group.vendorName}>
            {group.vendorName}
          </h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {group.files.length} Dokumen
          </p>
        </div>
        <button 
          onClick={() => onDownloadZip(group)}
          className="ml-3 p-2.5 bg-white border border-slate-200 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm active:scale-90"
          title="Download ZIP Vendor Ini"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </button>
      </div>
      <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
        {group.files.map((file) => (
          <div key={file.id} className="px-5 py-3 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 text-indigo-500">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-700 truncate" title={file.name}>
                  {file.name}
                </p>
                <p className="text-[10px] text-slate-400 font-medium">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
