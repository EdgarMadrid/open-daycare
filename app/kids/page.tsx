import { AppShell } from "@/components/layout/AppShell";
import { KidsBoard } from "@/components/kids/KidsBoard";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { createClient, getUserRole } from "@/utils/supabase/server";
import {
  AVATAR_PALETTE,
  MONTHS_ES,
  type MockKid,
} from "@/data/mock-kids";

// Mapeo centralizado de filas de `children` (join rooms) al tipo MockKid
// que renderiza KidsBoard. Los mocks de /kids se retiran en este spec.
async function childRowToMockKid(
  row: {
    id: string;
    full_name: string;
    birth_date: string;
    medical_notes: string | null;
    allergy_tags: string[];
    room_name: string;
  },
  index: number,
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
    linkedParentsLabel: "sin padres vinculados",
    tag: firstAllergy
      ? { type: "allergy", label: firstAllergy.toUpperCase() }
      : undefined,
    allergiesNote: row.medical_notes ?? undefined,
    birthDate: `${day} ${MONTHS_ES[month - 1]} ${year}`,
    admission: `${MONTHS_ES[today.getMonth()]} ${today.getFullYear()}`,
    parents: [],
  };
}

export default function KidsPage() {
  return (
    <AppShell>
      <Suspense fallback={<KidsBoardFallback />}>
        <KidsContent />
      </Suspense>
    </AppShell>
  );
}

function KidsBoardFallback() {
  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function KidsContent() {
  // Suspend prerender before any Supabase call: auth-js reads Date.now()
  // internally (session expiry check), which the prerender detector flags.
  await io();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Children data is staff-only: parents are bounced to the feed.
  const role = await getUserRole(cookieStore);
  if (role === "parent") {
    redirect("/");
  }

  const [kidsResult, roomsResult] = await Promise.all([
    supabase
      .from("children")
      .select(
        "id, full_name, birth_date, medical_notes, allergy_tags, room:rooms!inner(name)",
      )
      .order("created_at", { ascending: true }),
    supabase.from("rooms").select("name").order("name", { ascending: true }),
  ]);

  interface ChildRow {
    id: string;
    full_name: string;
    birth_date: string;
    medical_notes: string | null;
    allergy_tags: string[] | null;
    room: { name: string } | { name: string }[];
  }

  const childrenRows = (kidsResult.data ?? []) as unknown as ChildRow[];
  const kids: MockKid[] = await Promise.all(
    childrenRows.map(async (row, index) =>
      childRowToMockKid(
      {
        id: row.id,
        full_name: row.full_name,
        birth_date: row.birth_date,
        medical_notes: row.medical_notes,
        allergy_tags: row.allergy_tags ?? [],
        room_name: (Array.isArray(row.room) ? row.room[0] : row.room)?.name ?? "—",
      },
      index,
    ),
    ),
  );

  // Los mocks de /kids se retiran en este spec (SPEC 10): la pantalla
  // renderiza solo datos reales de la BD.
  const effectiveKids = kidsResult.error ? [] : kids;
  const rooms = roomsResult.data?.map((room) => room.name) ?? [];

  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
      <KidsBoard kids={effectiveKids} rooms={rooms} />
    </div>
  );
}
