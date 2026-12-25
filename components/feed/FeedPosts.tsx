import { cookies } from "next/headers";
import { io } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { fetchPosts } from "@/app/api/posts/posts-server";
import { FeedList } from "@/components/feed/FeedList";
import type { PostViewModel } from "@/data/posts";

// Server component: carga la primera página del feed (dinámica, lee cookies).
// Vive tras un límite de <Suspense> en la home. `childId` filtra por niño
// (SPEC 15, solo aplica en el feed de familia).
export async function FeedPosts({ childId }: { childId?: string } = {}) {
  let initialPosts: PostViewModel[] = [];
  let initialHasMore = false;
  let canEdit = false;
  try {
    await io();
    const supabase = await createClient(await cookies());
    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) {
      const { data: profile } = await supabase
        .from("users")
        .select("role, daycare_id")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (profile) {
        const page = await fetchPosts(supabase, profile, auth.user.id, 20, 0, childId ?? null);
        initialPosts = page.posts;
        initialHasMore = page.hasMore;
        canEdit = profile.role !== "parent";
      }
    }
  } catch (error) {
    console.error("home feed", error);
  }

  return (
    <FeedList
      initialPosts={initialPosts}
      initialHasMore={initialHasMore}
      canEdit={canEdit}
      childId={childId}
    />
  );
}
