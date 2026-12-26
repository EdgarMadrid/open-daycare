import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { NotificationToggles } from "@/components/family/NotificationToggles";
import { EditNameButton } from "@/components/family/EditNameModal";
import { ChangePasswordRow } from "@/components/family/ChangePasswordModal";
import { LogoutButton } from "@/components/family/LogoutButton";
import { initialsFromName } from "@/data/posts";
import { createClient } from "@/utils/supabase/server";
import { getSupportEmail } from "@/data/support";

// Mi cuenta de staff (SPEC 18, mockup mi-cuenta.dc.html). Componentes de
// familia del SPEC 16 reutilizados sin cambios (solo labels de staff).
export default function AccountPage() {
  return (
    <AppShell>
      <Suspense fallback={<AccountFallback />}>
        <AccountContent />
      </Suspense>
    </AppShell>
  );
}

function AccountFallback() {
  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function AccountContent() {
  // Suspend prerender before any Supabase call (auth-js reads Date.now()).
  await io();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("users")
    .select("role, full_name, notify_on_post, daily_summary_enabled, daycares(name)")
    .eq("id", auth.user.id)
    .maybeSingle();

  // Guard solo-staff (SPEC 13): un parent llega a su propia cuenta.
  if (profile?.role === "parent") {
    redirect("/family/account");
  }

  const name = profile?.full_name ?? auth.user.email?.split("@")[0] ?? "Usuario";
  const email = auth.user.email ?? "";

  // Meta "Rol · Daycare" (mismo cálculo que la sidebar). El embed
  // many-to-one `daycares(name)` devuelve objeto (no array) según PostgREST.
  const d = profile?.daycares as
    | { name?: string }
    | { name?: string }[]
    | undefined
    | null;
  const daycare = d ? (Array.isArray(d) ? d[0]?.name : d.name) : null;
  const meta =
    [
      profile?.role
        ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1)
        : null,
      daycare,
    ]
      .filter(Boolean)
      .join(" · ") || "\u00A0";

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

      {/* Tarjeta de perfil. Editar → EditNameModal (SPEC 16). */}
      <div className="mb-[18px] flex items-center gap-[18px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-5">
        <Avatar
          initials={initialsFromName(name)}
          bg="#F2937A"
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
        <EditNameButton currentName={name} email={email} />
      </div>

      <NotificationToggles
        labels={["Nuevos comentarios de familias", "Recordatorio de resumen (17:00)"]}
        initialValues={[profile?.notify_on_post ?? true, profile?.daily_summary_enabled ?? true]}
        userId={auth.user.id}
      />

      {/* Contraseña: modal (SPEC 16). Ayuda y soporte: mailto (SPEC 16). */}
      <div className="mb-[18px] overflow-hidden rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9]">
        <ChangePasswordRow />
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
