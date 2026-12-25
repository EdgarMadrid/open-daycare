import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { AllergyNotice } from "@/components/kids/AllergyNotice";
import { KidActionsPanel } from "@/components/kids/KidActionsPanel";
import { KidInfoTable } from "@/components/kids/KidInfoTable";
import { KidBackLink, KidProfileHeader } from "@/components/kids/KidProfileHeader";
import { cookies } from "next/headers";
import { createClient, getUserRole } from "@/utils/supabase/server";
import { findKid } from "@/utils/kid-view";

interface KidProfilePageProps {
  params: Promise<{ id: string }>;
}

export const instant = false;

// Lee un niño real por uuid (SPEC 10). El mapeo y la vinculación de padres
// viven en utils/kid-view (compartido con /family/kids/[id]). Fallback a
// mocks mientras haya datos de demo con slug (pantalla aún no migrada).

export async function generateMetadata({ params }: KidProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  // Metadata runs outside the render pass: io() doesn't guard here, so avoid
  // the age math (Date reads) entirely — only fetch the name.
  const supabase = await createClient(await cookies());
  const { data } = await supabase
    .from("children")
    .select("full_name")
    .eq("id", id)
    .maybeSingle();
  return { title: data ? `${data.full_name} · OpenDayCare` : "OpenDayCare" };
}

export default async function KidProfilePage({ params }: KidProfilePageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <Suspense fallback={<KidProfileFallback />}>
        <KidProfileContent id={id} />
      </Suspense>
    </AppShell>
  );
}

function KidProfileFallback() {
  return (
    <div className="mx-auto w-full max-w-[820px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function KidProfileContent({ id }: { id: string }) {
  // Suspend prerender before any Supabase call: auth-js reads Date.now()
  // internally (session expiry check), which the prerender detector flags.
  await io();
  // Children data is staff-only: parents are bounced to their family panel.
  const role = await getUserRole(await cookies());
  if (role === "parent") {
    redirect("/family/kids");
  }

  const kid = await findKid(id);
  if (!kid) notFound();

  return (
    <div className="mx-auto w-full max-w-[820px] px-5 pb-20 pt-[34px] sm:px-10">
      <KidBackLink />
      <div className="flex flex-wrap items-start gap-[26px]">
        <div className="flex min-w-[300px] max-md:min-w-0 flex-1 flex-col gap-[18px]">
          <KidProfileHeader kid={kid} />
          <AllergyNotice kid={kid} />
          <KidInfoTable kid={kid} />
        </div>
        <KidActionsPanel kid={kid} />
      </div>
    </div>
  );
}
