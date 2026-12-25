// SPEC 14 — /avisos: feed de actividad real (solo staff). Primera página
// server-rendered desde activity_events; el resto pagina vía /api/activity.
import { AppShell } from "@/components/layout/AppShell";
import { ActivityList } from "@/components/activity/ActivityList";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient, getUserRole } from "@/utils/supabase/server";
import { isStaffRole } from "@/utils/roles";
import { fetchActivity, type ActivityEventVM } from "@/data/activity";

export default function AvisosPage() {
  return (
    <AppShell>
      <Suspense fallback={<AvisosFallback />}>
        <AvisosContent />
      </Suspense>
    </AppShell>
  );
}

function AvisosFallback() {
  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function AvisosContent() {
  // Suspend prerender before any Supabase call: auth-js reads Date.now()
  // internally (session expiry check), which the prerender detector flags.
  await io();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Pantalla solo staff: parent → /family; sin sesión → login (SPEC 08).
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/login");
  }
  const role = await getUserRole(cookieStore);
  if (!role || !isStaffRole(role)) {
    redirect("/family");
  }

  const { events, hasMore }: { events: ActivityEventVM[]; hasMore: boolean } =
    await fetchActivity(supabase, 20, 0);

  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <div className="mb-[22px]">
        <div className="mb-1 text-[12.5px] font-extrabold uppercase tracking-[0.8px] text-[#D9583C]">
          Actividad
        </div>
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
          Avisos
        </h1>
      </div>
      <ActivityList initialEvents={events} initialHasMore={hasMore} />
    </div>
  );
}
