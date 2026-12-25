"use client";

import { useMemo, useState } from "react";
import type { MockKid } from "@/data/mock-kids";
import { Icon } from "@/components/ui/Icon";
import { KidListSection } from "./KidListSection";

interface KidsBrowserProps {
  kids: MockKid[];
  rooms: string[];
  hrefBase?: string;
}

const chipActiveClass =
  "cursor-pointer border-[1.5px] border-[#E2A48F] bg-[#FDEFE9] px-[11px] py-[5px] text-[12px] font-extrabold text-[#D9684A]";
const chipInactiveClass =
  "cursor-pointer border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-[11px] py-[5px] text-[12px] font-bold text-[#94887B] hover:border-[#F2A78E]";

export function KidsBrowser({ kids, rooms, hrefBase = "/kids" }: KidsBrowserProps) {
  const [query, setQuery] = useState("");
  const [room, setRoom] = useState<string | null>(null); // null = todas

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const kid of kids) {
      map.set(kid.room, (map.get(kid.room) ?? 0) + 1);
    }
    return map;
  }, [kids]);

  const normalized = query.trim().toLowerCase();
  const filtered = kids.filter((kid) => {
    if (room && kid.room !== room) return false;
    return normalized
      ? kid.fullName.toLowerCase().includes(normalized)
      : true;
  });

  return (
    <div>
      <div className="mb-[10px] flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setRoom(null)}
          className={room === null ? chipActiveClass : chipInactiveClass}
        >
          Todas ({kids.length})
        </button>
        {rooms.map((roomName) => (
          <button
            key={roomName}
            type="button"
            onClick={() => setRoom(room === roomName ? null : roomName)}
            className={room === roomName ? chipActiveClass : chipInactiveClass}
          >
            {roomName} ({counts.get(roomName) ?? 0})
          </button>
        ))}
      </div>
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
        <KidListSection kids={filtered} label={room ? `SALA ${room.toUpperCase()}` : "TODAS LAS SALAS"} hrefBase={hrefBase} />
      ) : (
        <p className="text-[14.5px] text-[#94887B]">
          {room || normalized
            ? "No hay niños que coincidan con los filtros."
            : "Todavía no hay niños registrados."}
        </p>
      )}
    </div>
  );
}
