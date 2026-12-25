import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AllergyNotice } from "@/components/kids/AllergyNotice";
import { KidInfoTable } from "@/components/kids/KidInfoTable";
import { KidBackLink, KidProfileHeader } from "@/components/kids/KidProfileHeader";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { findKid } from "@/utils/kid-view";

interface FamilyKidProfilePageProps {
  params: Promise<{ id: string }>;
}

export const instant = false;

// Perfil read-only del hijo; el título dinámico por nombre queda fuera del
// alcance: generateMetadata corre fuera del render pass y leer cookies ahí
// dispara prerender inestable bajo cacheComponents.
// Perfil del hijo read-only (SPEC 13): reutiliza los componentes de
// components/kids pero sin KidActionsPanel ni controles de edición. Solo se
// muestra si el hijo está en parent_children del parent; hijo ajeno →
// redirect a /family/kids.
export default function FamilyKidProfilePage({ params }: FamilyKidProfilePageProps) {
  return (
    <Suspense fallback={<KidProfileFallback />}>
      <FamilyKidProfileContent params={params} />
    </Suspense>
  );
}

function KidProfileFallback() {
  return (
    <div className="mx-auto w-full max-w-[820px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function FamilyKidProfileContent({ params }: FamilyKidProfilePageProps) {
  const { id } = await params;

  // Suspend prerender before any Supabase call (auth-js reads Date.now()).
  await io();
  const supabase = createClient(await cookies());
  const { data: auth } = await supabase.auth.getUser();

  if (auth.user) {
    const { data: link } = await supabase
      .from("parent_children")
      .select("child_id")
      .eq("parent_id", auth.user.id)
      .eq("child_id", id)
      .maybeSingle();
    if (!link) redirect("/family/kids");
  } else {
    redirect("/family/kids");
  }

  const kid = await findKid(id);
  if (!kid) redirect("/family/kids");

  return (
    <div className="mx-auto w-full max-w-[820px] px-5 pb-20 pt-[34px] sm:px-10">
      <KidBackLink href="/family/kids" />
      <div className="flex flex-wrap items-start gap-[26px]">
        <div className="flex min-w-[300px] max-md:min-w-0 flex-1 flex-col gap-[18px]">
          <KidProfileHeader kid={kid} hideEdit />
          <AllergyNotice kid={kid} />
          <KidInfoTable kid={kid} />
        </div>
      </div>
    </div>
  );
}
