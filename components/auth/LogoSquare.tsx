import { Icon } from "@/components/ui/Icon";

interface LogoSquareProps {
  size?: number;
  className?: string;
}

export function LogoSquare({ size = 58, className }: LogoSquareProps) {
  const radius = size === 58 ? 18 : 14;
  const shadow =
    size === 58
      ? "shadow-[0_12px_26px_-10px_rgba(238,129,100,.65)]"
      : "";
  return (
    <div
      style={{ width: size, height: size, borderRadius: radius }}
      className={`flex flex-none items-center justify-center bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] ${shadow} ${className ?? ""}`}
    >
      <Icon name="sun" size={Math.round(size * 0.52)} className="text-white" strokeWidth={2.2} />
    </div>
  );
}
