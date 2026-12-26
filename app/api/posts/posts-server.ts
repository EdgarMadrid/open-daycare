import type { SupabaseClient } from "@supabase/supabase-js";
import { mapPostRow, type PostRowLike, type PostViewModel } from "@/data/posts";

// Select anidado compartido por el handler y el helper server del feed.
export const POST_SELECT =
  "id, author_id, type, body, duration_minutes, published_at," +
  "room:rooms!posts_room_id_fkey(name)," +
  "post_rooms(rooms!post_rooms_room_id_fkey(name))," +
  "author:users!posts_author_id_fkey(full_name)," +
  "post_children(children(full_name))," +
  "post_photos(id, url, position)," +
  "comments(id, author_id, body, created_at, author:users!comments_author_id_fkey(full_name, role))," +
  "reactions(count)," +
  "my_reaction:reactions(user_id)," +
  "reaction_users:reactions(user_id, users!reactions_user_id_fkey(full_name))";

export type RawPostRow = Omit<PostRowLike, "room_name" | "author_name" | "comments"> & {
  room: { name: string } | null;
  post_rooms: Array<{ rooms: { name: string } | null } | null> | null;
  author: { full_name: string } | null;
  comments: Array<{
    id: string;
    author_id: string;
    body: string;
    created_at: string;
    author: { full_name: string; role?: string } | null;
  }> | null;
};

export function toViewModel(row: RawPostRow, viewerId: string): PostViewModel {
  return mapPostRow(
    {
      ...row,
      room_name: row.room?.name ?? null,
      author_name: row.author?.full_name ?? null,
      comments: (row.comments ?? []).map((comment) => ({
        id: comment.id,
        author_id: comment.author_id,
        body: comment.body,
        created_at: comment.created_at,
        author_name: comment.author?.full_name ?? null,
        author_role: comment.author?.role ?? null,
      })),
    },
    viewerId,
  );
}

export interface ProfileLike {
  role: string;
  daycare_id: string | null;
}

// Detalle de un post (SPEC 17). Misma visibilidad por rol que fetchPosts:
// staff → autores de su guardería; parent → etiquetado con sus hijos,
// announcements de sus salas (una o multi-sala) o daycare-wide de su
// guardería. Devuelve null si no existe o no es visible.
export async function fetchPostById(
  supabase: SupabaseClient,
  profile: ProfileLike,
  userId: string,
  postId: string,
  commentLimit = 20,
  commentOffset = 0,
): Promise<PostViewModel | null> {
  if (profile.role === "parent") {
    const { data: links } = await supabase
      .from("parent_children")
      .select("child_id")
      .eq("parent_id", userId);
    const childIds = (links ?? []).map((link) => link.child_id);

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
    const roomList = [...roomIds];

    const checks: Array<{ data: Array<{ id: string }> | null }> = [];

    // a) etiquetado con sus hijos (no announcement)
    if (childIds.length) {
      const { data } = await supabase
        .from("posts")
        .select("id, post_children!inner(child_id)")
        .eq("id", postId)
        .neq("type", "announcement")
        .in("post_children.child_id", childIds);
      checks.push({ data });
    }
    // b) announcement de sala de sus hijos
    if (roomList.length) {
      const { data } = await supabase
        .from("posts")
        .select("id")
        .eq("id", postId)
        .eq("type", "announcement")
        .in("room_id", roomList);
      checks.push({ data });
      // d) announcement multi-sala de sus hijos
      const { data: multi } = await supabase
        .from("posts")
        .select("id, post_rooms!inner(room_id)")
        .eq("id", postId)
        .eq("type", "announcement")
        .in("post_rooms.room_id", roomList);
      checks.push({ data: multi });
    }
    // c) daycare-wide de su guardería
    const { data: daycareUsers } = await supabase
      .from("users")
      .select("id")
      .eq("daycare_id", profile.daycare_id ?? "")
      .neq("role", "parent");
    if ((daycareUsers ?? []).length) {
      const { data } = await supabase
        .from("posts")
        .select("id, author_id, post_children(children(full_name)), post_rooms(room_id)")
        .eq("id", postId)
        .is("room_id", null)
        .in(
          "author_id",
          (daycareUsers ?? []).map((user) => user.id),
        );
      // daycare-wide: sin etiquetas de niños ni salas (igual que el feed).
      checks.push({
        data: (data ?? []).filter(
          (row) =>
            (row.post_children ?? []).length === 0 &&
            (row.post_rooms ?? []).length === 0,
        ) as Array<{ id: string }>,
      });
    }

    const visible = checks.some((check) => (check.data ?? []).length > 0);
    if (!visible) return null;
  } else {
    const { data: users } = await supabase
      .from("users")
      .select("id")
      .eq("daycare_id", profile.daycare_id ?? "");
    const { data } = await supabase
      .from("posts")
      .select("id")
      .eq("id", postId)
      .in(
        "author_id",
        (users ?? []).map((user) => user.id),
      );
    if ((data ?? []).length === 0) return null;
  }

  const commentSelect = POST_SELECT.replace(
    "comments(id, author_id, body, created_at, author:users!comments_author_id_fkey(full_name, role)),",
    "",
  );
  const { data, error } = await supabase
    .from("posts")
    .select(commentSelect)
    .eq("id", postId);
  if (error) throw new Error(error.message);

  const { data: commentRows, error: commentError } = await supabase
    .from("comments")
    .select("id, author_id, body, created_at, author:users!comments_author_id_fkey(full_name, role)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .range(commentOffset, commentOffset + commentLimit - 1);
  if (commentError) throw new Error(commentError.message);

  const { count: totalComments } = await supabase
    .from("comments")
    .select("id", { count: "exact", head: true })
    .eq("post_id", postId);

  const row = {
    ...(data[0] as unknown as RawPostRow),
    comments: (commentRows ?? []) as unknown as RawPostRow["comments"],
  };
  const post = toViewModel(row, userId);
  return { ...post, commentTotal: totalComments ?? post.comments.length };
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
  childId?: string | null,
): Promise<{ posts: PostViewModel[]; hasMore: boolean }> {
  if (profile.role === "parent") {
    const { data: links } = await supabase
      .from("parent_children")
      .select("child_id")
      .eq("parent_id", userId);
    const childIds = (links ?? []).map((link) => link.child_id);

    // Filtro por niño (SPEC 15): solo aplica si el childId pertenece al
    // parent; si no, se ignora (equivale a "Todos", sin 400).
    const scopedIds =
      childId && childIds.includes(childId) ? [childId] : childIds;

    // Salas donde están sus hijos (para los announcements de sala).
    const roomIds = new Set<string>();
    if (scopedIds.length > 0) {
      const { data: kids } = await supabase
        .from("children")
        .select("room_id")
        .in("id", scopedIds);
      for (const kid of kids ?? []) {
        if (kid.room_id) roomIds.add(kid.room_id);
      }
    }

    // Dos consultas (el embed filter de post_children no combina con or()):
    // a) posts etiquetados con sus hijos que no sean announcement;
    // b) announcements de las salas de sus hijos.
    // a) posts etiquetados con sus hijos que no sean announcement
    //    (embed !inner: sin etiquetas la fila queda excluida);
    const tagged = scopedIds.length
      ? await supabase
          .from("posts")
          .select(POST_SELECT.replace("post_children(children(full_name))", "post_children!inner(children(full_name))"))
          .in("post_children.child_id", scopedIds)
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
    // d) announcements multi-sala (post_rooms) que tocan salas de sus hijos.
    //    2 pasos: el !inner en la query de ids filtra filas padre (sin él el
    //    filtro embed es no-op y se cuelan announcements de salas ajenas);
    //    la query completa del paso 2 (sin filtro) conserva los nombres de
    //    todas las salas del post.
    let multiRoomRows: RawPostRow[] = [];
    if (roomList.length) {
      const ids = await supabase
        .from("posts")
        .select("id, post_rooms!inner(room_id)")
        .eq("type", "announcement")
        .in("post_rooms.room_id", roomList)
        .order("published_at", { ascending: false })
        .limit(offset + limit);
      if (ids.error) throw new Error(ids.error.message);
      const idList = (ids.data as Array<{ id: string }>).map((row) => row.id);
      if (idList.length > 0) {
        const full = await supabase
          .from("posts")
          .select(POST_SELECT)
          .in("id", idList)
          .order("published_at", { ascending: false })
          .limit(offset + limit);
        if (full.error) throw new Error(full.error.message);
        multiRoomRows = full.data as unknown as RawPostRow[];
      }
    }

    // c) posts para todas las salas (sin room_id y sin niños) del staff de
    //    la guardería del parent: visibles para todos.
    const { data: daycareUsers } = await supabase
      .from("users")
      .select("id")
      .eq("daycare_id", profile.daycare_id ?? "")
      .neq("role", "parent");
    const daycareWide = (daycareUsers ?? []).length
      ? await supabase
          .from("posts")
          .select(POST_SELECT)
          .in(
            "author_id",
            (daycareUsers ?? []).map((user) => user.id),
          )
          .is("room_id", null)
          .order("published_at", { ascending: false })
          .limit(offset + limit)
      : { data: [], error: null as { message: string } | null };

    if (tagged.error) throw new Error(tagged.error.message);
    if (announcements.error) throw new Error(announcements.error.message);
    if (daycareWide.error) throw new Error(daycareWide.error.message);

    const merged = [
      ...(tagged.data as unknown as RawPostRow[]),
      ...(announcements.data as unknown as RawPostRow[]),
      ...multiRoomRows,
      ...(daycareWide.data as unknown as RawPostRow[]).filter(
        (row) =>
          (row.post_children ?? []).length === 0 && (row.post_rooms ?? []).length === 0,
      ),
    ]
      .filter(
        (post, index, all) => all.findIndex((other) => other.id === post.id) === index,
      )
      .sort((a, b) => (a.published_at < b.published_at ? 1 : -1))
      .slice(offset, offset + limit);
    return { posts: merged.map((row) => toViewModel(row, userId)), hasMore: merged.length === limit };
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

  const posts = (data as unknown as RawPostRow[]).map((row) => toViewModel(row, userId));
  return { posts, hasMore: posts.length === limit };
}
