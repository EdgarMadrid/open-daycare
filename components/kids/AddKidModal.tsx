"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { NewKidInput } from "@/data/mock-kids";

interface AddKidModalProps {
  open: boolean;
  rooms: string[];
  saving: boolean;
  apiError?: string;
  onClose: () => void;
  onSaved: (input: NewKidInput) => void;
}

const inputClass =
  "w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B] focus:border-[#E2A48F]";

const inputValidClass = `${inputClass} border-[#EADFD0]`;
const inputInvalidClass = `${inputClass} border-[#E06B5A]`;

const labelClass =
  "mb-2 block text-[12px] font-extrabold tracking-[.7px] text-[#94887B]";

const errorClass = "mt-1.5 text-[12.5px] font-bold text-[#D9583C]";

interface FormState {
  fullName: string;
  birthDate: string;
  room: string;
  allergies: string;
  medicalNotes: string;
}

interface FormErrors {
  fullName?: string;
  birthDate?: string;
}

const EMPTY_FORM: FormState = {
  fullName: "",
  birthDate: "",
  room: "",
  allergies: "",
  medicalNotes: "",
};

// Valida "dd/mm/aaaa": formato, fecha real y no futura.
function validateBirthDate(value: string): string | undefined {
  if (!value.trim()) return "La fecha es requerida";
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return "Formato dd/mm/aaaa";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12) return "Fecha inválida";
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "Fecha inválida";
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date > today) return "La fecha no puede ser futura";
  return undefined;
}

export function AddKidModal({
  open,
  rooms,
  saving,
  apiError,
  onClose,
  onSaved,
}: AddKidModalProps) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});

  const close = useCallback(() => {
    setForm(EMPTY_FORM);
    setErrors({});
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    nameRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, close]);

  const clearErrorOnEdit = (field: keyof FormErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSave = () => {
    const nextErrors: FormErrors = {
      fullName: form.fullName.trim() ? undefined : "El nombre es requerido",
      birthDate: validateBirthDate(form.birthDate),
    };
    setErrors(nextErrors);
    if (nextErrors.fullName || nextErrors.birthDate) return;
    onSaved({ ...form, room: form.room || rooms[0] || "" });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#3F362E]/45 p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Agregar niño"
      onClick={close}
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,.35)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button
            type="button"
            onClick={close}
            className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-bold text-[#94887B]"
          >
            Cancelar
          </button>
          <span className="font-(family-name:--font-fredoka) text-[18px] font-semibold text-[#3F362E]">
            Agregar niño
          </span>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-extrabold text-[#D9583C] disabled:opacity-50"
          >
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>

        <div className="px-[26px] py-6">
          {apiError && (
            <div className="mb-5 flex gap-[11px] rounded-[14px] bg-[#FBEAE6] px-4 py-[13px]">
              <Icon
                name="info"
                size={20}
                strokeWidth={2}
                className="mt-px flex-none text-[#D9583C]"
              />
              <span className="text-[13.5px] font-bold leading-[1.45] text-[#D9583C]">
                {apiError}
              </span>
            </div>
          )}

          <label className={labelClass} htmlFor="add-kid-name">
            NOMBRE COMPLETO
          </label>
          <input
            id="add-kid-name"
            ref={nameRef}
            type="text"
            value={form.fullName}
            onChange={(event) => {
              setForm((prev) => ({ ...prev, fullName: event.target.value }));
              clearErrorOnEdit("fullName");
            }}
            placeholder="Ej. Martina López"
            className={`${errors.fullName ? inputInvalidClass : inputValidClass} mb-[18px]`}
          />
          {errors.fullName && (
            <p className={`${errorClass} -mt-[12px] mb-[18px]`}>{errors.fullName}</p>
          )}

          <div className="mb-[18px] flex flex-col gap-[14px] sm:flex-row">
            <div className="flex-1">
              <label className={labelClass} htmlFor="add-kid-birthdate">
                FECHA DE NACIMIENTO
              </label>
              <input
                id="add-kid-birthdate"
                type="text"
                value={form.birthDate}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, birthDate: event.target.value }));
                  clearErrorOnEdit("birthDate");
                }}
                placeholder="dd/mm/aaaa"
                className={errors.birthDate ? inputInvalidClass : inputValidClass}
              />
              {errors.birthDate && <p className={errorClass}>{errors.birthDate}</p>}
            </div>
            <div className="flex-1">
              <label className={labelClass} htmlFor="add-kid-room">
                SALA
              </label>
              <div className="relative">
                <select
                  id="add-kid-room"
                  value={form.room || rooms[0] || ""}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, room: event.target.value }))
                  }
                  className={`${inputValidClass} appearance-none pr-10 font-bold`}
                >
                  {rooms.map((room) => (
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
            value={form.allergies}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, allergies: event.target.value }))
            }
            placeholder="Ej. Maní, Lactosa"
            className={`${inputValidClass} mb-[18px]`}
          />

          <label className={labelClass} htmlFor="add-kid-notes">
            NOTAS MÉDICAS
          </label>
          <textarea
            id="add-kid-notes"
            value={form.medicalNotes}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, medicalNotes: event.target.value }))
            }
            placeholder="Indicaciones, medicación, contactos…"
            className={`${inputValidClass} min-h-[90px] resize-y leading-[1.5]`}
          />
        </div>
      </div>
    </div>
  );
}
