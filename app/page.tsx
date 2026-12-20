import { AppShell } from "@/components/layout/AppShell";
import { ComposeBox } from "@/components/feed/ComposeBox";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { FeedPosts } from "@/components/feed/FeedPosts";
import { SectionSeparator } from "@/components/ui/SectionSeparator";
import { Suspense } from "react";

// Primera página real del feed (server). El filtrado por rol vive en
// fetchPosts (staff ve toda la guardería; parent solo sus hijos + anuncios).
// La parte dinámica (cookies + DB) va tras <Suspense> para que el shell
// prerenderice como estático bajo cacheComponents.
export default function Home() {
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-[34px] sm:px-10">
        <FeedHeader
          eyebrow="GUARDERÍA · SALA SOLES"
          greeting="Buenas, Caro"
          meta="12 niños · martes 17 jun"
        />
        <ComposeBox />
        <SectionSeparator label="PUBLICADO HOY" />
        <Suspense fallback={<FeedSkeleton />}>
          <FeedPosts />
        </Suspense>
      </div>
    </AppShell>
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
