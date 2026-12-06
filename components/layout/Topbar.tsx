"use client";

import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-[#ECE0D0] bg-[#FFFDF9] px-4 md:hidden">
      <Logo />
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Abrir menú"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBE3D8] text-[#D9583C]"
      >
        <Icon name="menu" size={20} />
      </button>
    </header>
  );
}
