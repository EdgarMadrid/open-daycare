import { Icon } from "@/components/ui/Icon";

interface PhotoPlaceholderProps {
  label: string;
}

export function PhotoPlaceholder({ label }: PhotoPlaceholderProps) {
  return (
    <a
      href="/foto"
      className="mt-[14px] flex h-[200px] flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290]"
    >
      <Icon name="image" size={30} strokeWidth={1.7} />
      <span className="text-[13.5px]">{label}</span>
    </a>
  );
}
