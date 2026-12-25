// View model de los niños del parent autenticado (SPEC 15). Fuente única para
// los chips del feed de familia y la pantalla Mi cuenta: todo sale de la BD
// vía parent_children → children → rooms; cero mocks.
import type { SupabaseClient } from "@supabase/supabase-js";

export interface FamilyKidVM {
  id: string;
  fullName: string;
  relationship: "father" | "mother" | "guardian";
  ageLabel: string | null; // "3 años"; null si falta birth_date
  roomName: string | null; // "Sala Soles"
}

interface ParentChildRow {
  relationship: string;
  child: {
    id: string;
    full_name: string;
    birth_date: string | null;
    room: { name: string } | { name: string }[] | null;
  } | null;
}

// Edad en años completos con clamp a ≥ 0 (birth_date futura → 0).
function ageLabelFrom(birthDate: string | null): string | null {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) years -= 1;
  if (years < 0) years = 0;
  return `${years} ${years === 1 ? "año" : "años"}`;
}

export async function fetchFamilyKids(
  supabase: SupabaseClient,
  userId: string,
): Promise<FamilyKidVM[]> {
  const { data, error } = await supabase
    .from("parent_children")
    .select(
      "relationship, child:children(id, full_name, birth_date, room:rooms(name))",
    )
    .eq("parent_id", userId);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as ParentChildRow[];
  return rows
    .filter((row) => row.child)
    .map((row) => {
      const child = row.child!;
      const roomEntry = Array.isArray(child.room) ? child.room[0] : child.room;
      const relationship =
        row.relationship === "mother"
          ? "mother"
          : row.relationship === "guardian"
            ? "guardian"
            : "father";
      return {
        id: child.id,
        fullName: child.full_name,
        relationship,
        ageLabel: ageLabelFrom(child.birth_date),
        roomName: roomEntry?.name ?? null,
      } satisfies FamilyKidVM;
    });
}
