"use client";

import { useState } from "react";
import type { MockKid } from "@/data/mock-kids";
import { Icon } from "@/components/ui/Icon";
import { KidListSection } from "./KidListSection";

interface KidsBrowserProps {
  kids: MockKid[];
}

export function KidsBrowser({ kids }: KidsBrowserProps) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? kids.filter((kid) => kid.fullName.toLowerCase().includes(normalized))
    : kids;

  return (
    <div>
      <div className="mb-[22px] flex items-center gap-[11px] rounded-[14px] border border-[#ECE0D0] bg-[#FFFDF9] px-4 py-3">
        <Icon name="search" size={18} className="text-[#B0A290]" />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar niño…"
          className="w-full border-none bg-transparent text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
        />
      </div>
      {filtered.length > 0 ? (
        <KidListSection kids={filtered} />
      ) : (
        <p className="text-[14.5px] text-[#94887B]">
          No hay niños que coincidan con “{query}”.
        </p>
      )}
    </div>
  );
}
