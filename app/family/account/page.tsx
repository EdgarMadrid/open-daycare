import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { NotificationToggles } from "@/components/family/NotificationToggles";
import { LogoutButton } from "@/components/family/LogoutButton";
import { fetchFamilyKids } from "@/data/family-kids";
import { initialsFromName, avatarColorsFor } from "@/data/posts";
import { createClient } from "@/utils/supabase/server";
import { getSupportEmail } from "@/data/support";

// Mi cuenta de familia (SPEC 15, mockup familia-cuenta.dc.html). Solo parents
// (guard del layout/proxy, SPEC 13); sin sesión → login (proxy).
export default function FamilyAccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountContent />
    </Suspense>
  );
}

function AccountFallback() {
  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

const REL_LABEL: Record<string, string> = {
  father: "Papá",
  mother: "Mamá",
  guardian: "Tutor",
};

async function AccountContent() {
  // Suspend prerender before any Supabase call (auth-js reads Date.now()).
  await io();
  const supabase = createClient(await cookies());
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("users")
    .select("role, full_name")
    .eq("id", auth.user.id)
    .maybeSingle();

  const kids = await fetchFamilyKids(supabase, auth.user.id);
  const name = profile?.full_name ?? auth.user.email?.split("@")[0] ?? "Usuario";
  const email = auth.user.email ?? "";

  // Meta "Mamá/Papá/Tutor de {nombres}": parentescos reales de la BD.
  const labels = [...new Set(kids.map((kid) => REL_LABEL[kid.relationship] ?? "Tutor"))];
  const kidNames = kids.map((kid) => kid.fullName.split(" ")[0]);
  const meta =
    kids.length > 0 ? `${labels.join("/")} de ${kidNames.join(" y ")}` : name;

  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <div className="mb-[22px]">
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[.8px] text-[#D9583C]">
          AJUSTES
        </div>
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
          Mi cuenta
        </h1>
      </div>

      {/* Tarjeta de perfil. Editar: fuera de este spec. */}
      <div className="mb-[18px] flex items-center gap-[18px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-5">
        <Avatar
          initials={initialsFromName(name)}
          bg="#C9B6E8"
          text="#FFFFFF"
          size={64}
          fontSize={26}
        />
        <div className="min-w-0 flex-1">
          <div className="font-(family-name:--font-fredoka) text-[20px] font-semibold text-[#3F362E]">
            {name}
          </div>
          <div className="text-[14px] text-[#94887B]">{email}</div>
          <div className="mt-[2px] text-[13px] text-[#A89A8B]">{meta}</div>
        </div>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-xl border-[1.5px] border-[#ECE0D0] bg-white px-4 py-[9px] text-[14px] font-extrabold text-[#6E6359] opacity-70"
        >
          Editar
        </button>
      </div>

      {/* MIS HIJOS: datos reales de parent_children → children. */}
      <div className="mb-[18px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-[18px]">
        <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
          MIS HIJOS
        </div>
        {kids.length > 0 ? (
          <div className="flex flex-col gap-4">
            {kids.map((kid) => {
              const colors = avatarColorsFor(kid.fullName);
              const sub =
                [kid.ageLabel, kid.roomName ? `Sala ${kid.roomName}` : null]
                  .filter(Boolean)
                  .join(" · ") || "—";
              return (
                <div key={kid.id} className="flex items-center gap-[13px]">
                  <Avatar
                    initials={initialsFromName(kid.fullName).charAt(0)}
                    bg={colors.bg}
                    text={colors.text}
                    size={42}
                    fontSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-extrabold text-[#3F362E]">
                      {kid.fullName}
                    </div>
                    <div className="text-[13px] text-[#A89A8B]">{sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="m-0 text-[14.5px] text-[#94887B]">
            Aún no tienes niños vinculados.
          </p>
        )}
      </div>

      <NotificationToggles
        labels={["Avisos cuando se publica algo", "Resumen diario (19:00)"]}
      />

      {/* Contraseña: modal en paso 3. Ayuda y soporte: mailto (SPEC 16). */}
      <div className="mb-[18px] overflow-hidden rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9]">
        <div className="flex items-center justify-between border-b border-[#F0E6D8] px-[22px] py-4">
          <span className="text-[15px] font-semibold text-[#4A4038]">
            Cambiar contraseña
          </span>
          <Icon name="chevron-right" size={18} className="text-[#CBB89F]" />
        </div>
        <a
          href={`mailto:${getSupportEmail()}`}
          className="flex items-center justify-between px-[22px] py-4"
        >
          <span className="text-[15px] font-semibold text-[#4A4038]">
            Ayuda y soporte
          </span>
          <Icon name="chevron-right" size={18} className="text-[#CBB89F]" />
        </a>
      </div>

      <LogoutButton />
    </div>
  );
}
