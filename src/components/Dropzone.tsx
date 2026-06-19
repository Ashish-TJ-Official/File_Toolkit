import React, { useRef, useState } from 'react';
import { UploadCloud, FileUp } from 'lucide-react';

interface DropzoneProps {
  id: string;
  onFilesSelected: (files: File[]) => void;
  accept: string;
  multiple?: boolean;
  label: string;
  subLabel?: string;
}

export default function Dropzone({
  id,
  onFilesSelected,
  accept,
  multiple = false,
  label,
  subLabel = 'PDF files up to 200MB processed 100% locally'
}: DropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const filesArray = Array.from(e.dataTransfer.files) as File[];
      // Filter out invalid items depending on accept string
      // Just simple filter
      const acceptedFiles = filterFilesByAccept(filesArray, accept);
      if (acceptedFiles.length > 0) {
        onFilesSelected(multiple ? acceptedFiles : [acceptedFiles[0]]);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files) as File[];
      onFilesSelected(multiple ? filesArray : [filesArray[0]]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  // Helper file filter
  const filterFilesByAccept = (files: File[], acceptString: string): File[] => {
    if (!acceptString || acceptString === '*') return files;
    const acceptTypes = acceptString.split(',').map((t) => t.trim().toLowerCase());
    return files.filter((file) => {
      const fileName = file.name.toLowerCase();
      const fileType = file.type.toLowerCase();
      return acceptTypes.some((type) => {
        if (type.startsWith('.')) {
          return fileName.endsWith(type);
        }
        if (type.endsWith('/*')) {
          const typeGroup = type.replace('/*', '');
          return fileType.startsWith(typeGroup);
        }
        return fileType === type;
      });
    });
  };

  return (
    <div
      id={`dropzone-container-${id}`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={onButtonClick}
      className={`relative border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 group ${
        isDragActive
          ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]'
          : 'border-slate-200 bg-white hover:border-indigo-400 hover:bg-slate-50/50'
      }`}
    >
      <input
        ref={fileInputRef}
        id={`dropzone-input-${id}`}
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
      />

      <div className={`p-5 rounded-2xl mb-4 transition-all duration-300 ${
        isDragActive ? 'bg-indigo-100 text-indigo-600 scale-110' : 'bg-slate-50 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-500'
      }`}>
        {multiple ? (
          <FileUp className="h-10 w-10 stroke-[2]" />
        ) : (
          <UploadCloud className="h-10 w-10 stroke-[2]" />
        )}
      </div>

      <p className="text-base font-bold text-slate-800 leading-tight">
        {label}
      </p>
      
      <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-sm mt-2">
        {subLabel}
      </p>

      {/* Button simulator */}
      <span className="mt-5 px-5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-xs font-bold leading-none select-none transition-colors">
        Choose Files
      </span>
    </div>
  );
}
