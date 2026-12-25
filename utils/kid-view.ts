import { io } from "next/cache";
import { AVATAR_PALETTE, MONTHS_ES, type MockKid } from "@/data/mock-kids";
import type { MockParent } from "@/data/mock-kids";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

// Mapeo centralizado de filas de `children` (join rooms) al tipo MockKid que
// renderiza las pantallas de staff y de familia. Compartido por /kids y
// /family/kids para no duplicar la lógica de edad/avatario.
// Etiqueta de la tarjeta: "N padres vinculados" | "1 padre vinculado" |
// "sin padres vinculados" (SPEC 02). Cuenta vinculaciones reales (activas)
// e invitaciones pendientes.
function linkedParentsLabel(count: number): string {
  if (count === 0) return "sin padres vinculados";
  if (count === 1) return "1 padre vinculado";
  return `${count} padres vinculados`;
}

// Cuenta, en batch, vinculaciones activas + invitaciones pendientes por niño.
// Evita N+1: las listas de /kids y /family/kids la llaman una vez con todos
// los ids y pasan el conteo a childRowToMockKid.
export async function fetchParentsCounts(
  childIds: string[],
): Promise<Map<string, number>> {
  if (childIds.length === 0) return new Map();
  const supabase = await createClient(await cookies());
  const [linksResult, invitesResult] = await Promise.all([
    supabase.from("parent_children").select("child_id").in("child_id", childIds),
    supabase
      .from("invitations")
      .select("child_id")
      .in("child_id", childIds)
      .eq("status", "pending"),
  ]);
  const counts = new Map<string, number>();
  for (const link of linksResult.data ?? []) {
    counts.set(link.child_id, (counts.get(link.child_id) ?? 0) + 1);
  }
  for (const invite of invitesResult.data ?? []) {
    counts.set(invite.child_id, (counts.get(invite.child_id) ?? 0) + 1);
  }
  return counts;
}

export async function childRowToMockKid(
  row: {
    id: string;
    full_name: string;
    birth_date: string;
    medical_notes: string | null;
    allergy_tags: string[];
    room_name: string;
  },
  index: number,
  parentsCount = 0,
): Promise<MockKid> {
  // Age is request-time data under cacheComponents (prerender would
  // capture an unstable Date.now()).
  await io();
  const [year, month, day] = row.birth_date.split("-").map(Number);

  const birth = new Date(year, month - 1, day);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;

  const firstName = row.full_name.trim().split(/\s+/)[0];
  const [color, textColor] = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
  const firstAllergy = row.allergy_tags[0];

  return {
    id: row.id,
    firstName,
    fullName: row.full_name,
    initials: firstName.charAt(0).toUpperCase(),
    avatarColor: color,
    avatarTextColor: textColor,
    age,
    ageLabel: `${age} ${age === 1 ? "año" : "años"}`,
    room: row.room_name,
    linkedParentsLabel: linkedParentsLabel(parentsCount),
    tag: firstAllergy
      ? { type: "allergy", label: firstAllergy.toUpperCase() }
      : undefined,
    allergiesNote: row.medical_notes ?? undefined,
    birthDate: `${day} ${MONTHS_ES[month - 1]} ${year}`,
    admission: `${MONTHS_ES[today.getMonth()]} ${today.getFullYear()}`,
    parents: [],
  };
}

interface ChildDetailRow {
  id: string;
  full_name: string;
  birth_date: string;
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[] | null;
  room: { name: string } | { name: string }[];
}

// Lee un niño real por uuid (SPEC 10). Fallback a mocks mientras haya datos
// de demo con slug (pantalla aún no migrada por completo). Compartido por
// /kids/[id] y /family/kids/[id].
export async function findKid(id: string): Promise<MockKid | undefined> {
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
    const row = data as unknown as ChildDetailRow;
    const [year, month, day] = row.birth_date.split("-").map(Number);
    const birth = new Date(year, month - 1, day);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const beforeBirthday =
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if (beforeBirthday) age -= 1;

    const firstName = row.full_name.trim().split(/\s+/)[0];
    const [color, textColor] = AVATAR_PALETTE[0];
    const enrolled = row.enrolled_at.split("-").map(Number);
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
      const [pColor] = AVATAR_PALETTE[parents.length % AVATAR_PALETTE.length];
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
      const [pColor] = AVATAR_PALETTE[parents.length % AVATAR_PALETTE.length];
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
      linkedParentsLabel: linkedParentsLabel(parents.length),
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
