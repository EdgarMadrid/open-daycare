"use client";

import { ActionButton } from "@/components/ui/ActionButton";
import { Icon } from "@/components/ui/Icon";

interface KidsPageHeaderProps {
  onAddKid?: () => void;
}

const addKidButtonClass =
  "flex w-auto items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] px-[18px] py-[11px] text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,.75)] mb-0 cursor-pointer";

export function KidsPageHeader({ onAddKid }: KidsPageHeaderProps) {
  return (
    <div className="mb-[22px] flex items-end justify-between gap-4">
      <div>
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[.8px] text-[#D9583C]">
          GESTIÓN
        </div>
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
          Niños
        </h1>
      </div>
      {onAddKid ? (
        <button type="button" onClick={onAddKid} className={addKidButtonClass}>
          <Icon name="plus" size={17} strokeWidth={2.4} />
          Agregar niño
        </button>
      ) : (
        <ActionButton href="/agregar-nino" className="mb-0 w-auto">
          <Icon name="plus" size={17} strokeWidth={2.4} />
          Agregar niño
        </ActionButton>
      )}
    </div>
  );
}
