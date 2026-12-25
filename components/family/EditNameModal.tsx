"use client";

// Modal de edición del nombre completo (SPEC 16). Patrón visual de los
// specs 05–07 (AddKidModal). Guarda en users.full_name (browser client)
// y refresca la página server-side.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { createClient } from "@/utils/supabase/client";

const inputClass =
  "w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B] focus:border-[#E2A48F]";

const inputValidClass = `${inputClass} border-[#EADFD0]`;
const inputInvalidClass = `${inputClass} border-[#E06B5A]`;

const labelClass =
  "mb-2 block text-[12px] font-extrabold tracking-[.7px] text-[#94887B]";

const errorClass = "mt-1.5 text-[12.5px] font-bold text-[#D9583C]";

interface EditNameModalProps {
  currentName: string;
  email: string;
  onClose: () => void;
}

export function EditNameModal({
  currentName,
  email,
  onClose,
}: EditNameModalProps) {
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(currentName);
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const close = useCallback(() => {
    if (saving) return;
    setError(undefined);
    onClose();
  }, [onClose, saving]);

  useEffect(() => {
    nameRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [close]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("El nombre es requerido");
      return;
    }
    if (trimmed === currentName) {
      onClose();
      return;
    }
    setSaving(true);
    setError(undefined);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setError("Tu sesión expiró. Vuelve a iniciar sesión.");
      setSaving(false);
      return;
    }
    const { error: updateError } = await supabase
      .from("users")
      .update({ full_name: trimmed })
      .eq("id", auth.user.id);
    if (updateError) {
      setError("No se pudo guardar el nombre. Intenta de nuevo.");
      setSaving(false);
      return;
    }
    onClose();
    router.refresh();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#3F362E]/45 p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Editar perfil"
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
            Editar perfil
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
          {error && (
            <div className="mb-5 flex gap-[11px] rounded-[14px] bg-[#FBEAE6] px-4 py-[13px]">
              <Icon
                name="info"
                size={20}
                strokeWidth={2}
                className="mt-px flex-none text-[#D9583C]"
              />
              <span className="text-[13.5px] font-bold leading-[1.45] text-[#D9583C]">
                {error}
              </span>
            </div>
          )}

          <label className={labelClass} htmlFor="edit-name-full">
            NOMBRE COMPLETO
          </label>
          <input
            id="edit-name-full"
            ref={nameRef}
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(undefined);
            }}
            className={`${error ? inputInvalidClass : inputValidClass} mb-[18px]`}
          />
          {error && (
            <p className={`${errorClass} -mt-[12px] mb-[18px]`}>{error}</p>
          )}

          <label className={labelClass} htmlFor="edit-name-email">
            EMAIL (SOLO LECTURA)
          </label>
          <input
            id="edit-name-email"
            type="email"
            value={email}
            readOnly
            disabled
            className={`${inputClass} border-[#EADFD0] cursor-not-allowed bg-[#F6EEE4] text-[#94887B]`}
          />
        </div>
      </div>
    </div>
  );
}

// Botón "Editar" de la tarjeta de perfil: activa el modal (SPEC 16).
export function EditNameButton({
  currentName,
  email,
}: {
  currentName: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer rounded-xl border-[1.5px] border-[#ECE0D0] bg-white px-4 py-[9px] text-[14px] font-extrabold text-[#6E6359] hover:bg-[#FBF4EC]"
      >
        Editar
      </button>
      {open && (
        <EditNameModal
          currentName={currentName}
          email={email}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
