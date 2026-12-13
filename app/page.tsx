import { AppShell } from "@/components/layout/AppShell";
import { ComposeBox } from "@/components/feed/ComposeBox";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { FeedList } from "@/components/feed/FeedList";
import { SectionSeparator } from "@/components/ui/SectionSeparator";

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
        <FeedList />
      </div>
    </AppShell>
  );
}
