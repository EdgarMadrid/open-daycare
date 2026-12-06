import { Sidebar } from "@/components/layout/Sidebar";
import { ComposeBox } from "@/components/feed/ComposeBox";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { PostCard } from "@/components/feed/PostCard";
import { SectionSeparator } from "@/components/ui/SectionSeparator";
import { MOCK_POSTS } from "@/data/mock-posts";

export default function Home() {
  return (
    <div className="flex min-h-screen bg-[#F6ECDF]">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <main className="min-w-0 flex-1 md:h-screen md:overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-[34px] sm:px-10">
          <FeedHeader
            eyebrow="GUARDERÍA · SALA SOLES"
            greeting="Buenas, Caro"
            meta="12 niños · martes 17 jun"
          />
          <ComposeBox />
          <SectionSeparator label="PUBLICADO HOY" />
          <div className="flex flex-col gap-4">
            {MOCK_POSTS.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
