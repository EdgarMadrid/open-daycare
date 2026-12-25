"use client";

// Toggles de notificaciones de /family/account (SPEC 15). Estado local,
// default ON, sin persistencia (spec futuro). Estilo del mockup
// familia-cuenta.dc.html.
import { useState } from "react";

interface NotificationTogglesProps {
  labels: [string, string];
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`relative h-6 w-[42px] flex-none rounded-full transition-colors ${on ? "bg-[#5FB97E]" : "bg-[#DBCDBA]"}`}
    >
      <span
        className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white transition-all ${on ? "right-[3px]" : "left-[3px]"}`}
      />
    </button>
  );
}

export function NotificationToggles({ labels }: NotificationTogglesProps) {
  const [first, setFirst] = useState(true);
  const [second, setSecond] = useState(true);

  return (
    <div className="mb-[18px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-[18px]">
      <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
        NOTIFICACIONES
      </div>
      <div className="flex items-center justify-between border-b border-[#F0E6D8] py-2">
        <span className="text-[15px] text-[#4A4038]">{labels[0]}</span>
        <Toggle on={first} onClick={() => setFirst((v) => !v)} />
      </div>
      <div className="flex items-center justify-between py-2">
        <span className="text-[15px] text-[#4A4038]">{labels[1]}</span>
        <Toggle on={second} onClick={() => setSecond((v) => !v)} />
      </div>
    </div>
  );
}
