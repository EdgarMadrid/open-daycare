import type { ReactNode } from "react";

interface ActionButtonProps {
  children: ReactNode;
  href: string;
  onClick?: () => void;
  className?: string;
}

export function ActionButton({ children, href, onClick, className }: ActionButtonProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`flex w-auto items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] px-[18px] py-[11px] text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,.75)] ${className ?? ""}`}
    >
      {children}
    </a>
  );
}
