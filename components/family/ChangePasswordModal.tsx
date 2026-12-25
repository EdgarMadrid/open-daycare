"use client";

// Modal de cambio de contraseña (SPEC 16). Patrón visual de los specs 05–07.
// Verifica la contraseña actual con signInWithPassword (patrón estándar
// Supabase, un solo intento por submit) y luego cambia con
// auth.updateUser({ password }) — mantiene la sesión.
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { createClient } from "@/utils/supabase/client";

const inputClass =
  "w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B] focus:border-[#E2A48F]";

const inputValidClass = `${inputClass} border-[#EADFD0]`;
const inputInvalidClass = `${inputClass} border-[#E06B5A]`;

const labelClass =
  "mb-2 block text-[12px] font-extrabold tracking-[.7px] text-[#94887B]";

const errorClass = "mt-1.5 text-[12.5px] font-bold text-[#D9583C]";

interface ChangePasswordModalProps {
  onClose: () => void;
}

interface FormState {
  current: string;
  next: string;
  confirm: string;
}

interface FormErrors {
  current?: string;
  next?: string;
  confirm?: string;
}

const EMPTY_FORM: FormState = { current: "", next: "", confirm: "" };

const MIN_LENGTH = 8;

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const currentRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const close = useCallback(() => {
    if (saving) return;
    setErrors({});
    setApiError(undefined);
    onClose();
  }, [onClose, saving]);

  useEffect(() => {
    currentRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [close]);

  const clearErrorOnEdit = (field: keyof FormErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSave = async () => {
    const nextErrors: FormErrors = {
      current: form.current ? undefined : "La contraseña actual es requerida",
      next:
        form.next.length >= MIN_LENGTH
          ? undefined
          : `Debe tener al menos ${MIN_LENGTH} caracteres`,
      confirm:
        form.confirm === form.next
          ? undefined
          : "Las contraseñas no coinciden",
    };
    setErrors(nextErrors);
    if (nextErrors.current || nextErrors.next || nextErrors.confirm) return;

    setSaving(true);
    setApiError(undefined);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user?.email) {
      setApiError("Tu sesión expiró. Vuelve a iniciar sesión.");
      setSaving(false);
      return;
    }

    // 1. Verificar la actual (patrón estándar: falla → mensaje claro).
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: auth.user.email,
      password: form.current,
    });
    if (signInError) {
      setApiError("La contraseña actual es incorrecta");
      setSaving(false);
      return;
    }

    // 2. Cambiarla (updateUser mantiene la sesión).
    const { error: updateError } = await supabase.auth.updateUser({
      password: form.next,
    });
    if (updateError) {
      setApiError(
        updateError.code === "same_password"
          ? "La nueva contraseña debe ser distinta de la actual"
          : "No se pudo cambiar la contraseña. Intenta de nuevo.",
      );
      setSaving(false);
      return;
    }

    setSaving(false);
    setSaved(true);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#3F362E]/45 p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Cambiar contraseña"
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
            {saved ? "Listo" : "Cancelar"}
          </button>
          <span className="font-(family-name:--font-fredoka) text-[18px] font-semibold text-[#3F362E]">
            Cambiar contraseña
          </span>
          {saved ? (
            <span className="text-[15px] font-extrabold text-[#5FB97E]">
              ✓ Cambiada
            </span>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-extrabold text-[#D9583C] disabled:opacity-50"
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
          )}
        </div>

        <div className="px-[26px] py-6">
          {saved ? (
            <p className="m-0 text-[14.5px] leading-[1.5] text-[#4A4038]">
              Tu contraseña se actualizó correctamente. Úsala la próxima vez que
              inicien sesión.
            </p>
          ) : (
            <>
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

              <label className={labelClass} htmlFor="change-password-current">
                CONTRASEÑA ACTUAL
              </label>
              <input
                id="change-password-current"
                ref={currentRef}
                type="password"
                value={form.current}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, current: event.target.value }));
                  clearErrorOnEdit("current");
                }}
                autoComplete="current-password"
                className={`${errors.current ? inputInvalidClass : inputValidClass} mb-[18px]`}
              />
              {errors.current && (
                <p className={`${errorClass} -mt-[12px] mb-[18px]`}>
                  {errors.current}
                </p>
              )}

              <label className={labelClass} htmlFor="change-password-next">
                NUEVA CONTRASEÑA
              </label>
              <input
                id="change-password-next"
                type="password"
                value={form.next}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, next: event.target.value }));
                  clearErrorOnEdit("next");
                }}
                autoComplete="new-password"
                className={`${errors.next ? inputInvalidClass : inputValidClass} mb-[18px]`}
              />
              {errors.next && (
                <p className={`${errorClass} -mt-[12px] mb-[18px]`}>
                  {errors.next}
                </p>
              )}

              <label className={labelClass} htmlFor="change-password-confirm">
                CONFIRMAR NUEVA CONTRASEÑA
              </label>
              <input
                id="change-password-confirm"
                type="password"
                value={form.confirm}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, confirm: event.target.value }));
                  clearErrorOnEdit("confirm");
                }}
                autoComplete="new-password"
                className={errors.confirm ? inputInvalidClass : inputValidClass}
              />
              {errors.confirm && <p className={errorClass}>{errors.confirm}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Fila "Cambiar contraseña" de /family/account: abre el modal (SPEC 16).
export function ChangePasswordRow() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full cursor-pointer items-center justify-between border-b border-[#F0E6D8] bg-transparent px-[22px] py-4 text-left"
      >
        <span className="text-[15px] font-semibold text-[#4A4038]">
          Cambiar contraseña
        </span>
        <Icon name="chevron-right" size={18} className="text-[#CBB89F]" />
      </button>
      {open && <ChangePasswordModal onClose={() => setOpen(false)} />}
    </>
  );
}
