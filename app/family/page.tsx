import { Suspense } from "react";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { FeedPosts } from "@/components/feed/FeedPosts";
import { SectionSeparator } from "@/components/ui/SectionSeparator";
import { getViewerProfile } from "@/utils/profile";

// Home del panel de familia (SPEC 13): mismo feed real de SPEC 12 (el
// filtrado parent ya vive en fetchPosts). Sin ComposeBox ni acciones de
// publicación — POST /api/posts ya rechaza parents. El perfil (cookies)
// vive tras un límite de Suspense junto al feed.
export default function FamilyHome() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <FamilyHomeContent />
    </Suspense>
  );
}

async function FamilyHomeContent() {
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
      <SectionSeparator label="PUBLICADO HOY" />
      <FeedPosts />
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
