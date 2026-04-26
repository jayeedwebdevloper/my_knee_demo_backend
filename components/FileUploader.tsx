import React from 'react';
import { FiUpload, FiX, FiCheckCircle } from 'react-icons/fi';
import { cn } from './ui/utils';

interface FileUploaderProps {
  accept?: string;
  onFileSelect: (file: File) => void;
  currentFile?: File | null;
  label?: string;
}

export function FileUploader({ accept = 'image/*,video/*', onFileSelect, currentFile, label }: FileUploaderProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className="w-full">
      {label && <label className="block mb-2 text-[#0F172A]">{label}</label>}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all",
          dragActive
            ? "border-[#10B981] bg-[#10B981]/5"
            : "border-[#E2E8F0] hover:border-[#10B981] hover:bg-[#F1F5F9]"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          className="hidden"
        />

        {currentFile ? (
          <div className="flex items-center justify-center gap-3">
            <FiCheckCircle className="w-8 h-8 text-[#10B981]" />
            <div className="text-left">
              <p className="text-[#0F172A]">{currentFile.name}</p>
              <p className="text-sm text-[#64748B]">
                {(currentFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFileSelect(null as any);
              }}
              className="ml-auto p-2 hover:bg-[#FEE2E2] rounded-lg transition-colors"
            >
              <FiX className="w-5 h-5 text-[#EF4444]" />
            </button>
          </div>
        ) : (
          <div>
            <FiUpload className="w-12 h-12 text-[#64748B] mx-auto mb-4" />
            <p className="text-[#0F172A] mb-2">
              <span className="text-[#10B981]">Click to upload</span> or drag and drop
            </p>
            <p className="text-sm text-[#64748B]">
              {accept.includes('image') && accept.includes('video') ? 'Images or Videos' : accept.includes('image') ? 'Images only' : 'Videos only'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
