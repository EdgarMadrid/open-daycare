"use client";

import { useState } from "react";
import Link from "next/link";
import { FieldLabel } from "@/components/auth/FieldLabel";
import { GradientButton } from "@/components/auth/GradientButton";

const INPUT_CLASSES =
  "mb-[18px] w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px] text-[15px] text-[#3F362E] focus:outline-none placeholder:text-[#B6A99B]";

export function LoginForm() {
  const [email, setEmail] = useState("caro@opendaycare.com");
  const [password, setPassword] = useState("");

  return (
    <div className="w-full max-w-[392px]">
      <h2 className="m-0 mb-[6px] font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
        Iniciar sesión
      </h2>
      <p className="m-0 mb-[28px] text-[15px] text-[#94887B]">Ingresa para ver el día de hoy.</p>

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

      <GradientButton onClick={() => {}}>Iniciar sesión</GradientButton>

      <p className="m-0 mt-[24px] text-center text-[14.5px] text-[#94887B]">
        ¿Te invitó la guardería?{" "}
        <Link href="/auth/activate-account" className="font-extrabold text-[#C5503A]">
          Activa tu cuenta
        </Link>
      </p>
    </div>
  );
}
