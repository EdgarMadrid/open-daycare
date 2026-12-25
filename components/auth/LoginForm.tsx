"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FieldLabel } from "@/components/auth/FieldLabel";
import { GradientButton } from "@/components/auth/GradientButton";
import { createClient } from "@/utils/supabase/client";
import { isStaffRole } from "@/utils/profile";

const INPUT_CLASSES =
  "mb-[18px] w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px] text-[15px] text-[#3F362E] focus:outline-none placeholder:text-[#B6A99B]";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Ingresa tu email y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        if (authError.code === "email_not_confirmed") {
          setError("Confirma tu email antes de iniciar sesión. Revisa tu correo.");
        } else if (authError.code === "invalid_credentials") {
          setError("Email o contraseña incorrectos.");
        } else {
          setError("No se pudo iniciar sesión. Intenta de nuevo.");
        }
        if (process.env.NODE_ENV === "development") {
          console.error("[LoginForm] signInWithPassword error:", authError.code, authError.message);
        }
        return;
      }

      // Redirect by role (SPEC 13): staff lands on "/", parents on "/family".
      // A user without a row in `users` is treated as a parent (safe default).
      const { data: authData } = await supabase.auth.getUser();
      let destination = "/family";
      if (authData.user) {
        const { data: roleRow } = await supabase
          .from("users")
          .select("role")
          .eq("id", authData.user.id)
          .maybeSingle();
        if (isStaffRole(roleRow?.role)) destination = "/";
      }
      router.replace(destination);
    } catch (err) {
      console.error("[LoginForm] unexpected error:", err);
      setError("No se pudo iniciar sesión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[392px]">
      <h2 className="m-0 mb-[6px] font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
        Iniciar sesión
      </h2>
      <p className="m-0 mb-[28px] text-[15px] text-[#94887B]">Ingresa para ver el día de hoy.</p>

      <form onSubmit={handleLogin}>
        <FieldLabel htmlFor="login-email">Email</FieldLabel>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={INPUT_CLASSES}
        />

        <FieldLabel htmlFor="login-password" className="mb-[8px]">
          Contraseña
        </FieldLabel>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className={INPUT_CLASSES}
        />

        <div className="mb-[20px] text-right">
          <span className="cursor-pointer text-[13.5px] font-bold text-[#C5503A]">
            ¿Olvidaste tu contraseña?
          </span>
        </div>

        <GradientButton type="submit" disabled={loading}>
          {loading ? "Iniciando sesión…" : "Iniciar sesión"}
        </GradientButton>

        {error && (
          <p className="mt-[12px] text-[13.5px] font-semibold text-[#C5503A]">{error}</p>
        )}
      </form>

      <p className="m-0 mt-[24px] text-center text-[14.5px] text-[#94887B]">
        ¿Te invitó la guardería?{" "}
        <button
          type="button"
          onClick={() => setShowCode((prev) => !prev)}
          className="cursor-pointer border-none bg-transparent p-0 font-extrabold text-[#C5503A] text-[14.5px]"
        >
          Activa tu cuenta
        </button>
      </p>

      {showCode && (
        <div className="mt-[18px] rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px]">
          <FieldLabel htmlFor="login-invite-code" className="mb-[8px]">
            Código de invitación
          </FieldLabel>
          <input
            id="login-invite-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="XXXXX"
            maxLength={5}
            className="mb-[12px] w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px] font-(family-name:--font-fredoka) text-[18px] font-bold tracking-[3px] text-[#3F362E] outline-none"
          />
          <GradientButton
            type="button"
            disabled={code.trim().length !== 5}
            onClick={() =>
              router.push(
                `/auth/activate-account?code=${encodeURIComponent(code.trim().toUpperCase())}`,
              )
            }
          >
            Continuar
          </GradientButton>
        </div>
      )}
    </div>
  );
}
