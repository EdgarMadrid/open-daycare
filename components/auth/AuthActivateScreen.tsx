import Link from "next/link";
import { LogoSquare } from "@/components/auth/LogoSquare";
import { Avatar } from "@/components/ui/Avatar";
import { ActivateForm } from "@/components/auth/ActivateForm";

export interface InviteData {
  fullName: string;
  email: string;
  childName: string;
  childRoom: string;
  childInitial: string;
}

type AuthActivateScreenProps =
  | { invalidCode: string; invite?: undefined; initialCode?: undefined }
  | { invite: InviteData; invalidCode?: undefined; initialCode?: string };

const INVALID_MESSAGES: Record<string, string> = {
  missing: "No se recibió un código de invitación en el enlace.",
  invalid: "El código de invitación no es válido.",
  expired: "El código ha expirado.",
  used: "Este código ya fue utilizado.",
  cancelled: "Esta invitación fue cancelada.",
};

export function AuthActivateScreen({
  initialCode,
  invite,
  invalidCode,
}: AuthActivateScreenProps) {
  if (invalidCode) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FBF4EC] p-[40px]">
        <div className="w-full max-w-[440px]">
          <LogoSquare size={58} className="mb-[22px]" />
          <h1 className="m-0 mb-2 font-(family-name:--font-fredoka) text-[32px] leading-[1.15] font-semibold text-[#3F362E]">
            Invitación no válida
          </h1>
          <div className="flex gap-[11px] rounded-[14px] bg-[#FBEAE6] px-4 py-[13px]">
            <span className="text-[13.5px] leading-[1.45] font-bold text-[#D9583C]">
              {INVALID_MESSAGES[invalidCode] ?? INVALID_MESSAGES.invalid}
            </span>
          </div>
          <p className="m-0 mt-[18px] text-[14.5px] text-[#94887B]">
            Solicita a la guardería un nuevo enlace de invitación o{" "}
            <Link
              href="/auth/login"
              className="font-semibold text-[#D9583C] underline underline-offset-2"
            >
              inicia sesión
            </Link>
            .
          </p>
        </div>
      </main>
    );
  }

  // With the discriminated union, reaching here guarantees `invite`,
  // but destructuring loses the correlation, so guard explicitly.
  if (!invite) return null;
  const data = invite;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FBF4EC] p-[40px]">
      <div className="w-full max-w-[440px]">
        <LogoSquare size={58} className="mb-[22px]" />
        <h1 className="m-0 mb-2 font-(family-name:--font-fredoka) text-[32px] leading-[1.15] font-semibold text-[#3F362E]">
          Te damos la bienvenida a OpenDayCare, {data.fullName.split(" ")[0]}
        </h1>
        <p className="m-0 mb-[26px] text-[15.5px] leading-[1.55] text-[#94887B]">
          Te invitaron a seguir el día de tu hijo. Crea tu contraseña para activar la cuenta.
        </p>

        <div className="mb-[22px] flex items-center gap-[14px] rounded-[16px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px]">
          <Avatar
            initials={data.childInitial}
            bg="#A9D9E8"
            text="#1F7A93"
            size={44}
            fontSize={19}
          />
          <div>
            <div className="text-[13px] text-[#94887B]">Te invitaron a seguir a</div>
            <div className="font-(family-name:--font-fredoka) text-[17px] font-semibold text-[#3F362E]">
              {data.childName} · {data.childRoom}
            </div>
          </div>
        </div>

        <ActivateForm initialCode={initialCode ?? ""} inviteEmail={data.email} />
      </div>
    </main>
  );
}
