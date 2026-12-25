// Chips de filtro por niño del feed de familia (SPEC 15, mockup
// familia-feed.dc.html). Server component: los chips son links a
// /family?child=<childId>; el filtrado vive en la URL y fetchPosts.
import Link from "next/link";
import { cookies } from "next/headers";
import { avatarColorsFor, initialsFromName } from "@/data/posts";
import { fetchFamilyKids } from "@/data/family-kids";
import { createClient } from "@/utils/supabase/server";

interface FamilyKidChipsProps {
  userId: string;
  activeChildId?: string; // ausente = "Todos"
}

export async function FamilyKidChips({ userId, activeChildId }: FamilyKidChipsProps) {
  const supabase = createClient(await cookies());
  const kids = await fetchFamilyKids(supabase, userId);
  if (kids.length === 0) return null;

  const chipBase =
    "flex items-center gap-2 rounded-full border-[1.5px] py-[7px] pr-4 pl-2 text-[14px] font-extrabold";
  const activeChip = "border-[#3F362E] bg-[#3F362E] text-white";
  const idleChip = "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]";

  return (
    <div className="mb-[22px] flex flex-wrap gap-[10px]">
      {kids.map((kid) => {
        const colors = avatarColorsFor(kid.fullName);
        const active = kid.id === activeChildId;
        return (
          <Link
            key={kid.id}
            href={`/family?child=${kid.id}`}
            className={`${chipBase} ${active ? activeChip : idleChip}`}
          >
            <span
              className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full font-(family-name:--font-fredoka) text-[13px] font-semibold"
              style={{ background: colors.bg, color: colors.text }}
            >
              {initialsFromName(kid.fullName).charAt(0)}
            </span>
            {kid.fullName.split(" ")[0]}
          </Link>
        );
      })}
      <Link href="/family" className={`${chipBase} ${activeChildId ? idleChip : activeChip}`}>
        Todos
      </Link>
    </div>
  );
}
