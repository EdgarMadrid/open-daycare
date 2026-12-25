import { Suspense } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { KidsBrowser } from "@/components/kids/KidsBrowser";
import { createClient } from "@/utils/supabase/server";
import { childRowToMockKid, fetchParentsCounts } from "@/utils/kid-view";
import type { MockKid } from "@/data/mock-kids";

// Hijos del parent autenticado vía parent_children (SPEC 11). Vista sin
// acciones de staff: sin "Agregar niño", sin editar, sin vincular padre.
export default function FamilyKidsPage() {
  return (
    <Suspense fallback={<FamilyKidsFallback />}>
      <FamilyKidsContent />
    </Suspense>
  );
}

function FamilyKidsFallback() {
  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function FamilyKidsContent() {
  // Suspend prerender before any Supabase call (auth-js reads Date.now()).
  await io();
  const supabase = createClient(await cookies());
  const { data: auth } = await supabase.auth.getUser();

  let kids: MockKid[] = [];
  if (auth.user) {
    const { data } = await supabase
      .from("parent_children")
      .select(
        "child:children(id, full_name, birth_date, medical_notes, allergy_tags, room:rooms(name))",
      )
      .eq("parent_id", auth.user.id);

    const rows = (data ?? []) as unknown as Array<{
      child: {
        id: string;
        full_name: string;
        birth_date: string;
        medical_notes: string | null;
        allergy_tags: string[] | null;
        room: { name: string } | { name: string }[] | null;
      } | null;
    }>;

    const parentsCounts = await fetchParentsCounts(
      rows.filter((link) => link.child).map((link) => link.child!.id),
    );
    kids = await Promise.all(
      rows
        .filter((link) => link.child)
        .map((link, index) =>
          childRowToMockKid(
            {
              id: link.child!.id,
              full_name: link.child!.full_name,
              birth_date: link.child!.birth_date,
              medical_notes: link.child!.medical_notes,
              allergy_tags: link.child!.allergy_tags ?? [],
              room_name:
                (Array.isArray(link.child!.room)
                  ? link.child!.room[0]
                  : link.child!.room)?.name ?? "—",
            },
            index,
            parentsCounts.get(link.child!.id) ?? 0,
          ),
        ),
    );
  }

  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
      <div className="mb-6">
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[.8px] text-[#D9583C]">
          FAMILIA
        </div>
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
          Niños
        </h1>
        <p className="m-0 mt-[5px] text-[14.5px] text-[#94887B]">
          Tus peques vinculados
        </p>
      </div>
      {kids.length > 0 ? (
        <KidsBrowser kids={kids} rooms={[...new Set(kids.map((kid) => kid.room))]} hrefBase="/family/kids" />
      ) : (
        <p className="text-[14.5px] text-[#94887B]">
          Aún no tienes niños vinculados.
        </p>
      )}
    </div>
  );
}
