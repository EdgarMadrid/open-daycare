import type { ReactNode } from "react";

interface ActionButtonProps {
  children: ReactNode;
  href: string;
  onClick?: () => void;
}

export function ActionButton({ children, href, onClick }: ActionButtonProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="mb-[18px] flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-3 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,.75)]"
    >
      {children}
    </a>
  );
}
