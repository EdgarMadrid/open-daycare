"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ParentLinksCard } from "./ParentLinksCard";
import type { MockKid } from "@/data/mock-kids";

interface KidActionsPanelProps {
  kid: MockKid;
}

export function KidActionsPanel({ kid }: KidActionsPanelProps) {
  return (
    <div className="flex w-[300px] flex-none flex-col gap-[14px] max-md:w-full">
      <Link
        href="/resumen-dia"
        className="flex w-full items-center justify-center gap-[9px] rounded-[14px] bg-[#3F362E] py-[13px] text-[15px] font-extrabold text-white"
      >
        <Icon name="sun" size={18} />
        Resumen del día
      </Link>
      <ParentLinksCard kid={kid} />
    </div>
  );
}
