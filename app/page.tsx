import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/AppShell";
import { ComposeBox } from "@/components/feed/ComposeBox";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { FeedList } from "@/components/feed/FeedList";
import { SectionSeparator } from "@/components/ui/SectionSeparator";
import { createClient } from "@/utils/supabase/server";
import { fetchPosts } from "@/app/api/posts/posts-server";

// Primera página real del feed (server). El filtrado por rol vive en
// fetchPosts (staff ve toda la guardería; parent solo sus hijos + anuncios).
export default async function Home() {
  let initialPosts = [] as Awaited<ReturnType<typeof fetchPosts>>["posts"];
  let initialHasMore = false;
  try {
    const supabase = await createClient(await cookies());
    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) {
      const { data: profile } = await supabase
        .from("users")
        .select("role, daycare_id")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (profile) {
        const page = await fetchPosts(supabase, profile, auth.user.id, 20, 0);
        initialPosts = page.posts;
        initialHasMore = page.hasMore;
      }
    }
  } catch (error) {
    console.error("home feed", error);
  }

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
        <FeedList initialPosts={initialPosts} initialHasMore={initialHasMore} />
      </div>
    </AppShell>
  );
}
