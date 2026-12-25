"use client";

// Toggles de notificaciones de /family/account (SPEC 16). Valores iniciales
// de users (notify_on_post / daily_summary_enabled); cada cambio persiste
// con update en users (browser client), optimista con rollback si falla.
// Estilo del mockup familia-cuenta.dc.html.
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

interface NotificationTogglesProps {
  labels: [string, string];
  initialValues: [boolean, boolean];
  userId: string;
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

export function NotificationToggles({
  labels,
  initialValues,
  userId,
}: NotificationTogglesProps) {
  const [first, setFirst] = useState(initialValues[0]);
  const [second, setSecond] = useState(initialValues[1]);
  const [error, setError] = useState(false);

  const persist = async (
    index: 0 | 1,
    next: boolean,
    revert: (v: boolean) => void,
  ) => {
    const column = index === 0 ? "notify_on_post" : "daily_summary_enabled";
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("users")
      .update({ [column]: next })
      .eq("id", userId);
    if (updateError) {
      revert(!next); // rollback optimista
      setError(true);
    } else {
      setError(false);
    }
  };

  const toggle = (index: 0 | 1) => {
    const setter = index === 0 ? setFirst : setSecond;
    const current = index === 0 ? first : second;
    const next = !current;
    setter(next);
    const revert = (v: boolean) => (index === 0 ? setFirst(v) : setSecond(v));
    void persist(index, next, revert);
  };

  return (
    <div className="mb-[18px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-[18px]">
      <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
        NOTIFICACIONES
      </div>
      {error && (
        <p className="mb-[10px] text-[12.5px] font-bold text-[#D9583C]">
          No se pudo guardar el cambio. Intenta de nuevo.
        </p>
      )}
      <div className="flex items-center justify-between border-b border-[#F0E6D8] py-2">
        <span className="text-[15px] text-[#4A4038]">{labels[0]}</span>
        <Toggle on={first} onClick={() => toggle(0)} />
      </div>
      <div className="flex items-center justify-between py-2">
        <span className="text-[15px] text-[#4A4038]">{labels[1]}</span>
        <Toggle on={second} onClick={() => toggle(1)} />
      </div>
    </div>
  );
}
