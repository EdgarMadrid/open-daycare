import { AppShell } from "@/components/layout/AppShell";
import { KidsBoard } from "@/components/kids/KidsBoard";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { createClient, getUserRole } from "@/utils/supabase/server";
import { childRowToMockKid, fetchParentsCounts } from "@/utils/kid-view";
import { type MockKid } from "@/data/mock-kids";

// Los mocks de /kids se retiran en este spec (SPEC 10). El mapeo de filas
// a MockKid vive en utils/kid-view (compartido con /family/kids).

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

  // Children data is staff-only: parents are bounced to their family panel.
  const role = await getUserRole(cookieStore);
  if (role === "parent") {
    redirect("/family/kids");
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
  const parentsCounts = await fetchParentsCounts(
    childrenRows.map((row) => row.id),
  );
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
      parentsCounts.get(row.id) ?? 0,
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
