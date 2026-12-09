import type { ReactNode } from "react";

interface FieldLabelProps {
  children: ReactNode;
  htmlFor?: string;
  className?: string;
}

export function FieldLabel({ children, htmlFor, className }: FieldLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-2 block text-[12px] font-bold uppercase tracking-[0.7px] text-[#94887B] ${className ?? ""}`}
    >
      {children}
    </label>
  );
}
