import type { SupabaseClient } from "@supabase/supabase-js";
import { mapPostRow, type PostRowLike, type PostViewModel } from "@/data/posts";

// Select anidado compartido por el handler y el helper server del feed.
export const POST_SELECT =
  "id, author_id, type, body, published_at," +
  "room:rooms(name)," +
  "author:users!posts_author_id_fkey(full_name)," +
  "post_children(children(full_name))," +
  "post_photos(id, url, position)," +
  "comments(id, author_id, body, created_at, author:users!comments_author_id_fkey(full_name))," +
  "reactions(count)," +
  "my_reaction:reactions(user_id)";

export type RawPostRow = Omit<PostRowLike, "room_name" | "author_name" | "comments"> & {
  room: { name: string } | null;
  author: { full_name: string } | null;
  comments: Array<{
    id: string;
    author_id: string;
    body: string;
    created_at: string;
    author: { full_name: string } | null;
  }> | null;
};

export function toViewModel(row: RawPostRow): PostViewModel {
  return mapPostRow({
    ...row,
    room_name: row.room?.name ?? null,
    author_name: row.author?.full_name ?? null,
    comments: (row.comments ?? []).map((comment) => ({
      id: comment.id,
      author_id: comment.author_id,
      body: comment.body,
      created_at: comment.created_at,
      author_name: comment.author?.full_name ?? null,
    })),
  });
}

export interface ProfileLike {
  role: string;
  daycare_id: string | null;
}

// Filtrado por rol a nivel server (RLS queda simple — gap documentado).
// Staff/admin: todos los posts de su guardería. Parent: posts etiquetados con
// alguno de sus hijos + announcements de las salas de sus hijos.
export async function fetchPosts(
  supabase: SupabaseClient,
  profile: ProfileLike,
  userId: string,
  limit: number,
  offset: number,
): Promise<{ posts: PostViewModel[]; hasMore: boolean }> {
  if (profile.role === "parent") {
    const { data: links } = await supabase
      .from("parent_children")
      .select("child_id")
      .eq("parent_id", userId);
    const childIds = (links ?? []).map((link) => link.child_id);

    // Salas donde están sus hijos (para los announcements de sala).
    const roomIds = new Set<string>();
    if (childIds.length > 0) {
      const { data: kids } = await supabase
        .from("children")
        .select("room_id")
        .in("id", childIds);
      for (const kid of kids ?? []) {
        if (kid.room_id) roomIds.add(kid.room_id);
      }
    }

    // Dos consultas (el embed filter de post_children no combina con or()):
    // a) posts etiquetados con sus hijos que no sean announcement;
    // b) announcements de las salas de sus hijos.
    // a) posts etiquetados con sus hijos que no sean announcement
    //    (embed !inner: sin etiquetas la fila queda excluida);
    const tagged = childIds.length
      ? await supabase
          .from("posts")
          .select(POST_SELECT.replace("post_children(children(full_name))", "post_children!inner(children(full_name))"))
          .in("post_children.child_id", childIds)
          .neq("type", "announcement")
          .order("published_at", { ascending: false })
          .limit(offset + limit)
      : { data: [], error: null as { message: string } | null };
    const roomList = [...roomIds];
    const announcements = roomList.length
      ? await supabase
          .from("posts")
          .select(POST_SELECT)
          .eq("type", "announcement")
          .in("room_id", roomList)
          .order("published_at", { ascending: false })
          .limit(offset + limit)
      : { data: [], error: null as { message: string } | null };

    if (tagged.error) throw new Error(tagged.error.message);
    if (announcements.error) throw new Error(announcements.error.message);

    const merged = [
      ...(tagged.data as unknown as RawPostRow[]),
      ...(announcements.data as unknown as RawPostRow[]),
    ]
      .sort((a, b) => (a.published_at < b.published_at ? 1 : -1))
      .slice(offset, offset + limit);
    return { posts: merged.map(toViewModel), hasMore: merged.length === limit };
  }

  // Staff/admin: posts de su guardería. Todo post es de un author_id de
  // la guardería (los anuncios y etiquetados vienen del staff local).
  const { data: users } = await supabase
    .from("users")
    .select("id")
    .eq("daycare_id", profile.daycare_id ?? "");
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .in(
      "author_id",
      (users ?? []).map((user) => user.id),
    )
    .order("published_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);

  const posts = (data as unknown as RawPostRow[]).map(toViewModel);
  return { posts, hasMore: posts.length === limit };
}
