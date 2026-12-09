"use client";

import { useState } from "react";
import Link from "next/link";
import { FieldLabel } from "@/components/auth/FieldLabel";
import { GradientButton } from "@/components/auth/GradientButton";
import { Icon } from "@/components/ui/Icon";

const INPUT_CLASSES =
  "mb-[18px] w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px] text-[15px] text-[#3F362E] focus:outline-none placeholder:text-[#B6A99B]";

export function ActivateForm({ code, email }: { code: string; email: string }) {
  const [inviteCode, setInviteCode] = useState(code);
  const [inputEmail, setInputEmail] = useState(email);
  const [password, setPassword] = useState("");
  const [authorized, setAuthorized] = useState(true);

  return (
    <div>
      <FieldLabel htmlFor="invite-code" className="mb-[8px]">
        Código de invitación
      </FieldLabel>
      <input
        id="invite-code"
        value={inviteCode}
        onChange={(e) => setInviteCode(e.target.value)}
        className={`${INPUT_CLASSES} font-(family-name:--font-fredoka) text-[18px] font-bold tracking-[3px]`}
      />

      <FieldLabel htmlFor="invite-email" className="mb-[8px]">
        Email
      </FieldLabel>
      <input
        id="invite-email"
        type="email"
        value={inputEmail}
        onChange={(e) => setInputEmail(e.target.value)}
        className={INPUT_CLASSES}
      />

      <FieldLabel htmlFor="invite-password" className="mb-[8px]">
        Crear contraseña
      </FieldLabel>
      <input
        id="invite-password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        className="mb-[18px] w-full rounded-[14px] border-[1.5px] border-[#F2A78E] bg-white px-[16px] py-[14px] text-[15px] text-[#3F362E] focus:outline-none placeholder:text-[#B6A99B]"
      />

      <label className="mb-[24px] flex cursor-pointer items-start gap-[12px] rounded-[14px] bg-[#FBF1D6] px-[16px] py-[14px]">
        <span className="relative mt-[1px] flex h-6 w-6 flex-none">
          <input
            type="checkbox"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            className="peer h-6 w-6 appearance-none rounded-[8px] border-0 focus:outline-none"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[8px] bg-[#5FB97E] opacity-0 peer-checked:opacity-100">
            <Icon name="check" size={15} className="text-white" strokeWidth={3} />
          </span>
        </span>
        <span className="text-[14px] leading-[1.45] text-[#8A7234]">
          Autorizo a la guardería a tomar y compartir fotos de mi hijo dentro de la app.
        </span>
      </label>

      <GradientButton onClick={() => {}}>Activar mi cuenta</GradientButton>

      <p className="m-0 mt-[22px] text-center text-[14.5px] text-[#94887B]">
        ¿Ya tienes cuenta?{" "}
        <Link href="/auth/login" className="font-extrabold text-[#C5503A]">
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}
