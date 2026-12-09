import { MOCK_INVITE } from "@/data/mock-invites";
import { LogoSquare } from "@/components/auth/LogoSquare";
import { InviteeCard } from "@/components/auth/InviteeCard";
import { ActivateForm } from "@/components/auth/ActivateForm";

export function AuthActivateScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FBF4EC] p-[40px]">
      <div className="w-full max-w-[440px]">
        <LogoSquare size={58} className="mb-[22px]" />
        <h1 className="m-0 mb-2 font-(family-name:--font-fredoka) text-[32px] leading-[1.15] font-semibold text-[#3F362E]">
          Bienvenida a OpenDayCare
        </h1>
        <p className="m-0 mb-[26px] text-[15.5px] leading-[1.55] text-[#94887B]">
          Te invitaron a seguir el día de tu hijo. Crea tu contraseña para activar la cuenta.
        </p>

        <InviteeCard />

        <ActivateForm code={MOCK_INVITE.code} email={MOCK_INVITE.email} />
      </div>
    </main>
  );
}
