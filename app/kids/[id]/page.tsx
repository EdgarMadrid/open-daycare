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
import { AVATAR_PALETTE, MONTHS_ES, type MockKid, type MockParent } from "@/data/mock-kids";

interface KidProfilePageProps {
  params: Promise<{ id: string }>;
}

export const instant = false;

interface ChildRow {
  id: string;
  full_name: string;
  birth_date: string;
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[] | null;
  room: { name: string } | { name: string }[];
}

// Lee un niño real por uuid (SPEC 10). Fallback a mocks mientras haya datos
// de demo con slug (pantalla aún no migrada por completo).
async function findKid(id: string): Promise<MockKid | undefined> {
  // Age math uses `new Date()` — request-time under cacheComponents.
  await io();
  const supabase = await createClient(await cookies());
  const { data } = await supabase
    .from("children")
    .select(
      "id, full_name, birth_date, enrolled_at, medical_notes, allergy_tags, room:rooms!inner(name)",
    )
    .eq("id", id)
    .maybeSingle();

  if (data) {
    const row = data as unknown as ChildRow;
    const [year, month, day] = row.birth_date.split("-").map(Number);
    const birth = new Date(year, month - 1, day);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const beforeBirthday =
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if (beforeBirthday) age -= 1;

    const firstName = row.full_name.trim().split(/\s+/)[0];
    const [color, textColor] = AVATAR_PALETTE[0];    const enrolled = row.enrolled_at.split("-").map(Number);
    const firstAllergy = (row.allergy_tags ?? [])[0];
    const roomName = (Array.isArray(row.room) ? row.room[0] : row.room)?.name ?? "—";

    // Vinculación real (SPEC 11): padres activos desde parent_children + usuarios,
    // invitaciones pendientes desde invitations.
    const RELATION_LABELS: Record<string, string> = {
      father: "Papá",
      mother: "Mamá",
      guardian: "Tutor/a",
    };
    const [linked, pendingInvites] = await Promise.all([
      supabase
        .from("parent_children")
        .select("relationship, parent:users(id, full_name)")
        .eq("child_id", row.id),
      supabase
        .from("invitations")
        .select("full_name, email, relationship")
        .eq("child_id", row.id)
        .eq("status", "pending"),
    ]);

    const parents: MockParent[] = [];
    const linkedRows = (linked.data ?? []) as unknown as Array<{
      relationship: string;
      parent: { id: string; full_name: string } | null;
    }>;
    for (const link of linkedRows) {
      const parentRow = Array.isArray(link.parent) ? link.parent[0] : link.parent;
      if (!parentRow?.full_name) continue;
      const pName = parentRow.full_name;
      const pFirst = pName.trim().split(/\s+/)[0];
      const [pColor, ] = AVATAR_PALETTE[parents.length % AVATAR_PALETTE.length];
      parents.push({
        id: parentRow.id,
        name: pName,
        relation: RELATION_LABELS[link.relationship] ?? "Tutor/a",
        initials: pFirst.charAt(0).toUpperCase(),
        avatarColor: pColor,
        status: "active",
        note: "Cuenta activa",
      });
    }
    const pendingRows = (pendingInvites.data ?? []) as Array<{
      full_name: string;
      email: string;
      relationship: string;
    }>;
    for (const inv of pendingRows) {
      const pFirst = inv.full_name.trim().split(/\s+/)[0];
      const [pColor, ] = AVATAR_PALETTE[parents.length % AVATAR_PALETTE.length];
      parents.push({
        id: `pending-${inv.email}`,
        name: inv.full_name,
        relation: RELATION_LABELS[inv.relationship] ?? "Tutor/a",
        initials: pFirst.charAt(0).toUpperCase(),
        avatarColor: pColor,
        status: "pending",
        note: `Invitación a ${inv.email}`,
      });
    }

    return {
      id: row.id,
      firstName,
      fullName: row.full_name,
      initials: firstName.charAt(0).toUpperCase(),
      avatarColor: color,
      avatarTextColor: textColor,
      age,
      ageLabel: `${age} ${age === 1 ? "año" : "años"}`,
      room: roomName,
      linkedParentsLabel: "sin padres vinculados",
      tag: firstAllergy
        ? { type: "allergy", label: firstAllergy.toUpperCase() }
        : undefined,
      allergiesNote: row.medical_notes ?? undefined,
      birthDate: `${day} ${MONTHS_ES[month - 1]} ${year}`,
      admission: `${enrolled[2]} ${MONTHS_ES[enrolled[1] - 1]} ${enrolled[0]}`,
      parents,
    };
  }

  const { MOCK_KIDS } = await import("@/data/mock-kids");
  return MOCK_KIDS.find((candidate) => candidate.id === id);
}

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
  // Children data is staff-only: parents are bounced to the feed.
  const role = await getUserRole(await cookies());
  if (role === "parent") {
    redirect("/");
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
