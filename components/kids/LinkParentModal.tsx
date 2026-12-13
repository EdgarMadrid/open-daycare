"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { NewParentInput } from "@/data/mock-kids";

interface LinkParentModalProps {
  kidFullName: string;
  open: boolean;
  onClose: () => void;
  onSubmit: (input: NewParentInput) => void;
}

const RELATIONS = ["Mamá", "Papá", "Tutor/a"] as const;

const inputClass =
  "w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B] focus:border-[#E2A48F]";

const inputValidClass = `${inputClass} border-[#EADFD0]`;
const inputInvalidClass = `${inputClass} border-[#E06B5A]`;

const labelClass =
  "mb-2 block text-[12px] font-extrabold tracking-[.7px] text-[#94887B]";

const errorClass = "mt-1.5 text-[12.5px] font-bold text-[#D9583C]";

interface FormState {
  name: string;
  email: string;
  relation: (typeof RELATIONS)[number];
}

interface FormErrors {
  name?: string;
  email?: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  relation: "Mamá",
};

// Código de invitación: 5 chars A-Z0-9 sin caracteres ambiguos (0/O/1/I).
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInvitationCode(): string {
  let code = "";
  for (let i = 0; i < 5; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function validateEmail(value: string): string | undefined {
  if (!value.trim()) return "El email es requerido";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
    return "Formato de email inválido";
  return undefined;
}

export function LinkParentModal({
  kidFullName,
  open,
  onClose,
  onSubmit,
}: LinkParentModalProps) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [invitationCode, setInvitationCode] = useState(generateInvitationCode);

  const close = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setInvitationCode(generateInvitationCode());
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    nameRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  const clearErrorOnEdit = (field: keyof FormErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = () => {
    const nextErrors: FormErrors = {
      name: form.name.trim() ? undefined : "El nombre es requerido",
      email: validateEmail(form.email),
    };
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.email) return;
    onSubmit({ ...form, invitationCode });
    close();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#3F362E]/45 p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Vincular padre"
      onClick={close}
    >
      <div
        className="w-full max-w-[480px] overflow-hidden rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,.35)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <div>
            <div className="font-(family-name:--font-fredoka) text-[18px] font-semibold text-[#3F362E]">
              Vincular padre
            </div>
            <div className="text-[13px] text-[#A89A8B]">a {kidFullName}</div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar"
            className="flex h-[34px] w-[34px] cursor-pointer flex-none items-center justify-center rounded-[10px] border-none bg-[#F0E6D8] text-[#94887B]"
          >
            <Icon name="x" size={18} strokeWidth={2.2} />
          </button>
        </div>

        <div className="px-[26px] py-[22px]">
          <div className="mb-5 flex gap-[11px] rounded-[14px] bg-[#E3ECFB] px-4 py-[13px]">
            <Icon
              name="info"
              size={20}
              strokeWidth={2}
              className="mt-px flex-none text-[#4E72C8]"
            />
            <span className="text-[13.5px] leading-[1.45] text-[#3F5694]">
              Le enviaremos un correo con un código para que active su cuenta.
              Solo verá el feed de {kidFullName}.
            </span>
          </div>

          <label className={labelClass} htmlFor="link-parent-name">
            NOMBRE DEL PADRE/MADRE
          </label>
          <input
            id="link-parent-name"
            ref={nameRef}
            type="text"
            value={form.name}
            onChange={(event) => {
              setForm((prev) => ({ ...prev, name: event.target.value }));
              clearErrorOnEdit("name");
            }}
            placeholder="Ej. Diego Fernández"
            className={`${errors.name ? inputInvalidClass : inputValidClass} mb-[18px]`}
          />
          {errors.name && (
            <p className={`${errorClass} -mt-[12px] mb-[18px]`}>{errors.name}</p>
          )}

          <label className={labelClass} htmlFor="link-parent-email">
            EMAIL
          </label>
          <input
            id="link-parent-email"
            type="email"
            value={form.email}
            onChange={(event) => {
              setForm((prev) => ({ ...prev, email: event.target.value }));
              clearErrorOnEdit("email");
            }}
            placeholder="correo@ejemplo.com"
            className={`${errors.email ? inputInvalidClass : inputValidClass} mb-[18px]`}
          />
          {errors.email && (
            <p className={`${errorClass} -mt-[12px] mb-[18px]`}>{errors.email}</p>
          )}

          <div className="mb-[10px] text-[12px] font-extrabold tracking-[.7px] text-[#94887B]">
            PARENTESCO
          </div>
          <div className="mb-5 flex gap-[9px]">
            {RELATIONS.map((relation) => (
              <button
                key={relation}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, relation }))}
                className={`flex-1 cursor-pointer rounded-full border-[1.5px] py-[11px] text-[14px] font-extrabold ${
                  form.relation === relation
                    ? "border-[#9FB8EC] bg-[#CCD8F4] text-[#4E72C8]"
                    : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
                }`}
              >
                {relation}
              </button>
            ))}
          </div>

          <div className="mb-5 rounded-[16px] border-[1.5px] border-dashed border-[#E6D08A] bg-[#FBF1D6] px-[18px] py-[18px] text-center">
            <div className="mb-2 text-[12px] font-extrabold tracking-[.7px] text-[#A88526]">
              CÓDIGO DE INVITACIÓN
            </div>
            <div className="font-(family-name:--font-fredoka) text-[34px] font-semibold tracking-[7px] text-[#8A7234]">
              {invitationCode}
            </div>
            <div className="mt-[6px] text-[13px] text-[#A88526]">
              Vence en 7 días
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex w-full cursor-pointer items-center justify-center gap-[9px] rounded-[14px] border-none bg-gradient-to-b from-[#F4977E] to-[#EE8164] py-[14px] text-[15.5px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)]"
          >
            <Icon name="send" size={19} strokeWidth={2} className="text-white" />
            Enviar invitación
          </button>
        </div>
      </div>
    </div>
  );
}
