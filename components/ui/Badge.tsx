import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  bg: string;
  text: string;
  size?: "small" | "large";
}

export function Badge({ children, bg, text, size = "large" }: BadgeProps) {
  return (
    <span
      className={`flex-none rounded-full font-extrabold ${
        size === "large" ? "px-[9px] py-[5px] text-[11px]" : "px-[9px] py-1 text-[10.5px]"
      }`}
      style={{ background: bg, color: text }}
    >
      {children}
    </span>
  );
}
