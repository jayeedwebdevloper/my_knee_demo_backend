import React from 'react';
import { cn } from './ui/utils';

interface LanguageToggleProps {
  value: 'EN' | 'ES';
  onChange: (value: 'EN' | 'ES') => void;
}

export function LanguageToggle({ value, onChange }: LanguageToggleProps) {
  return (
    <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1">
      <button
        onClick={() => onChange('EN')}
        className={cn(
          "px-4 py-2 rounded-md transition-all",
          value === 'EN'
            ? "bg-white text-[#0A1F44] shadow-sm"
            : "text-[#64748B] hover:text-[#0F172A]"
        )}
      >
        EN
      </button>
      <button
        onClick={() => onChange('ES')}
        className={cn(
          "px-4 py-2 rounded-md transition-all",
          value === 'ES'
            ? "bg-white text-[#0A1F44] shadow-sm"
            : "text-[#64748B] hover:text-[#0F172A]"
        )}
      >
        ES
      </button>
    </div>
  );
}
