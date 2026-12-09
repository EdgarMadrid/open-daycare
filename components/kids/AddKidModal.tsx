"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { ROOMS } from "@/data/mock-kids";

interface AddKidModalProps {
  open: boolean;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B] focus:border-[#E2A48F]";

const labelClass =
  "mb-2 block text-[12px] font-extrabold tracking-[.7px] text-[#94887B]";

export function AddKidModal({ open, onClose }: AddKidModalProps) {
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    nameRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#3F362E]/45 p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Agregar niño"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,.35)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-bold text-[#94887B]"
          >
            Cancelar
          </button>
          <span className="font-(family-name:--font-fredoka) text-[18px] font-semibold text-[#3F362E]">
            Agregar niño
          </span>
          <button
            type="button"
            className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-extrabold text-[#D9583C]"
          >
            Guardar
          </button>
        </div>

        <div className="px-[26px] py-6">
          <label className={labelClass} htmlFor="add-kid-name">
            NOMBRE COMPLETO
          </label>
          <input
            id="add-kid-name"
            ref={nameRef}
            type="text"
            placeholder="Ej. Martina López"
            className={`${inputClass} mb-[18px]`}
          />

          <div className="mb-[18px] flex flex-col gap-[14px] sm:flex-row">
            <div className="flex-1">
              <label className={labelClass} htmlFor="add-kid-birthdate">
                FECHA DE NACIMIENTO
              </label>
              <input
                id="add-kid-birthdate"
                type="text"
                placeholder="dd/mm/aaaa"
                className={inputClass}
              />
            </div>
            <div className="flex-1">
              <label className={labelClass} htmlFor="add-kid-room">
                SALA
              </label>
              <div className="relative">
                <select
                  id="add-kid-room"
                  defaultValue="Soles"
                  className={`${inputClass} appearance-none pr-10 font-bold`}
                >
                  {ROOMS.map((room) => (
                    <option key={room} value={room}>
                      {room}
                    </option>
                  ))}
                </select>
                <Icon
                  name="chevron-down"
                  size={16}
                  strokeWidth={2.2}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#B0A290]"
                />
              </div>
            </div>
          </div>

          <label className={labelClass} htmlFor="add-kid-allergies">
            ALERGIAS (ETIQUETAS)
          </label>
          <input
            id="add-kid-allergies"
            type="text"
            placeholder="Ej. Maní, Lactosa"
            className={`${inputClass} mb-[18px]`}
          />

          <label className={labelClass} htmlFor="add-kid-notes">
            NOTAS MÉDICAS
          </label>
          <textarea
            id="add-kid-notes"
            placeholder="Indicaciones, medicación, contactos…"
            className={`${inputClass} min-h-[90px] resize-y leading-[1.5]`}
          />
        </div>
      </div>
    </div>
  );
}
