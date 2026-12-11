'use client';

import React, { RefObject } from 'react';
import { UploadCloud, type LucideIcon } from 'lucide-react';

interface ImageDropzoneProps {
  label: string;
  icon: LucideIcon;
  iconColorClass: string;
  activeColorClass: string;
  helperText: string;
  files: File[];
  emptyStateText: string;
  filledStateText: (count: number) => string;
  inputRef: RefObject<HTMLInputElement | null>;
  onFilesSelected: (files: File[]) => void;
}

const ImageDropzone: React.FC<ImageDropzoneProps> = ({
  label,
  icon: Icon,
  iconColorClass,
  activeColorClass,
  helperText,
  files,
  emptyStateText,
  filledStateText,
  inputRef,
  onFilesSelected,
}) => {
  return (
    <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm flex flex-col items-center text-center space-y-6">
      <div className="text-left w-full mb-2">
        <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center">
          <Icon size={20} className={`mr-2 ${iconColorClass}`} /> {label}
        </h3>
      </div>

      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept="image/*"
        multiple
        onChange={(e) => onFilesSelected(Array.from(e.target.files || []))}
      />

      <button
        onClick={() => inputRef.current?.click()}
        className={`w-full h-40 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all bg-slate-50 ${files.length > 0 ? activeColorClass : 'border-slate-200'}`}
      >
        <div className="p-4 rounded-full mb-3 bg-white text-slate-300 shadow-sm">
          <UploadCloud size={28} />
        </div>
        <span className="text-sm font-black uppercase tracking-widest text-slate-400">
          {files.length > 0 ? filledStateText(files.length) : emptyStateText}
        </span>
      </button>
      <p className="text-[10px] text-slate-400 font-medium italic">{helperText}</p>
    </div>
  );
};

export default ImageDropzone;
