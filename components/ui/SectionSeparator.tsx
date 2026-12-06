interface SectionSeparatorProps {
  label: string;
}

export function SectionSeparator({ label }: SectionSeparatorProps) {
  return (
    <div className="mb-[14px] flex items-center gap-[14px]">
      <span className="text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
        {label}
      </span>
      <span className="h-px flex-1 bg-[#E7DAC8]" />
    </div>
  );
}
