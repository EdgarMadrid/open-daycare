import { Suspense } from "react";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { FeedPosts } from "@/components/feed/FeedPosts";
import { FamilyKidChips } from "@/components/feed/FamilyKidChips";
import { SectionSeparator } from "@/components/ui/SectionSeparator";
import { getViewerProfile } from "@/utils/profile";

// Home del panel de familia (SPEC 13/15): feed real de SPEC 12 con chips de
// filtro por niño (SPEC 15). El filtrado vive en la URL (?child=<childId>) y
// fetchPosts valida el childId contra parent_children. Sin ComposeBox ni
// acciones de publicación — POST /api/posts ya rechaza parents. El perfil
// (cookies) vive tras un límite de Suspense junto al feed.
export default async function FamilyHome({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const { child } = await searchParams;
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <FamilyHomeContent childId={child} />
    </Suspense>
  );
}

async function FamilyHomeContent({ childId }: { childId?: string }) {
  const profile = await getViewerProfile();
  const name = profile?.name ?? "";
  const firstName = name.split(" ")[0];

  return (
    <div className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-[34px] sm:px-10">
      <FeedHeader
        eyebrow="FAMILIA"
        greeting={firstName ? `Hola ${firstName}` : "Hola"}
        meta="El día de tu peque"
      />
      {profile && (
        <FamilyKidChips userId={profile.id} activeChildId={childId} />
      )}
      <SectionSeparator label="PUBLICADO HOY" />
      <FeedPosts childId={childId} />
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-40 animate-pulse rounded-2xl bg-[#ECE0D0]/60" />
      <div className="h-40 animate-pulse rounded-2xl bg-[#ECE0D0]/60" />
    </div>
  );
}
