"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FieldLabel } from "@/components/auth/FieldLabel";
import { GradientButton } from "@/components/auth/GradientButton";

const INPUT_CLASSES =
  "mb-[18px] w-full rounded-[14px] border-[1.5px] bg-white px-[16px] py-[14px] text-[15px] text-[#3F362E] focus:outline-none placeholder:text-[#B6A99B]";
const INPUT_VALID = `${INPUT_CLASSES} border-[#EADFD0]`;
const INPUT_INVALID = `${INPUT_CLASSES} border-[#E06B5A]`;

const ERROR_TEXT = "mt-[-10px] mb-[18px] text-[12.5px] font-bold text-[#D9583C]";

interface FormErrors {
  code?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export function ActivateForm({
  initialCode,
}: {
  initialCode: string;
}) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [inputEmail, setInputEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [authorized, setAuthorized] = useState(true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const clearErrorOnEdit = (field: keyof FormErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleActivate() {
    setApiError(null);

    const nextErrors: FormErrors = {
      code: inviteCode.trim() ? undefined : "El código es requerido",
      email: !inputEmail.trim()
        ? "El email es requerido"
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail.trim())
          ? "Formato de email inválido"
          : undefined,
      password:
        password.length < 6
          ? "La contraseña debe tener al menos 6 caracteres"
          : undefined,
      confirm:
        confirm !== password ? "Las contraseñas no coinciden" : undefined,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      const response = await fetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: inviteCode,
          email: inputEmail,
          password,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo activar la cuenta");
      }
      setSuccess(true);
      router.replace("/auth/login?activated=1");
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "No se pudo activar la cuenta",
      );
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div>
        <div className="mb-[24px] flex gap-[11px] rounded-[14px] bg-[#CFEBD8] px-4 py-[13px]">
          <span className="text-[13.5px] leading-[1.45] font-bold text-[#3E9B6C]">
            Cuenta activada. Inicia sesión para ver el feed.
          </span>
        </div>
        <Link
          href="/auth/login"
          className="font-extrabold text-[#C5503A] text-[15px]"
        >
          Ir a iniciar sesión →
        </Link>
      </div>
    );
  }

  return (
    <div>
      {apiError && (
        <div className="mb-[20px] flex gap-[11px] rounded-[14px] bg-[#FBEAE6] px-4 py-[13px]">
          <span className="text-[13.5px] leading-[1.45] font-bold text-[#D9583C]">
            {apiError}
          </span>
        </div>
      )}

      <FieldLabel htmlFor="invite-code" className="mb-[8px]">
        Código de invitación
      </FieldLabel>
      <input
        id="invite-code"
        value={inviteCode}
        onChange={(e) => {
          setInviteCode(e.target.value.toUpperCase());
          clearErrorOnEdit("code");
        }}
        className={`${errors.code ? INPUT_INVALID : INPUT_VALID} mb-[18px] font-(family-name:--font-fredoka) text-[18px] font-bold tracking-[3px]`}
      />
      {errors.code && <p className={ERROR_TEXT}>{errors.code}</p>}

      <FieldLabel htmlFor="invite-email" className="mb-[8px]">
        Email
      </FieldLabel>
      <input
        id="invite-email"
        type="email"
        value={inputEmail}
        onChange={(e) => {
          setInputEmail(e.target.value);
          clearErrorOnEdit("email");
        }}
        placeholder="correo@ejemplo.com"
        className={`${errors.email ? INPUT_INVALID : INPUT_VALID} mb-[18px]`}
      />
      {errors.email && <p className={ERROR_TEXT}>{errors.email}</p>}

      <FieldLabel htmlFor="invite-password" className="mb-[8px]">
        Crear contraseña
      </FieldLabel>
      <input
        id="invite-password"
        type="password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          clearErrorOnEdit("password");
        }}
        placeholder="••••••••"
        className={`${errors.password ? INPUT_INVALID : INPUT_VALID} mb-[18px]`}
      />
      {errors.password && <p className={ERROR_TEXT}>{errors.password}</p>}

      <FieldLabel htmlFor="invite-confirm" className="mb-[8px]">
        Confirmar contraseña
      </FieldLabel>
      <input
        id="invite-confirm"
        type="password"
        value={confirm}
        onChange={(e) => {
          setConfirm(e.target.value);
          clearErrorOnEdit("confirm");
        }}
        placeholder="••••••••"
        className={`${errors.confirm ? INPUT_INVALID : INPUT_VALID} mb-[18px]`}
      />
      {errors.confirm && <p className={ERROR_TEXT}>{errors.confirm}</p>}

      <label className="mb-[24px] flex cursor-pointer items-start gap-[12px] rounded-[14px] bg-[#FBF1D6] px-[16px] py-[14px]">
        <span className="relative mt-[1px] flex h-6 w-6 flex-none">
          <input
            type="checkbox"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            className="peer h-6 w-6 appearance-none rounded-[8px] border-0 focus:outline-none"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[8px] bg-[#5FB97E] opacity-0 peer-checked:opacity-100">
            <span className="text-white">✓</span>
          </span>
        </span>
        <span className="text-[14px] leading-[1.45] text-[#8A7234]">
          Autorizo a la guardería a tomar y compartir fotos de mi hijo dentro de la app.
        </span>
      </label>

      <GradientButton
        type="button"
        onClick={() => void handleActivate()}

        disabled={loading}
      >
        {loading ? "Activando…" : "Activar mi cuenta"}
      </GradientButton>

      <p className="m-0 mt-[22px] text-center text-[14.5px] text-[#94887B]">
        ¿Ya tienes cuenta?{" "}
        <Link href="/auth/login" className="font-extrabold text-[#C5503A]">
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}
