// Sync feed → detalle (SPEC 17): el feed vive en el router cache y se
// re-monta con datos viejos al volver del detalle. Las mutaciones del
// detalle (reacciones/comentarios) registran el estado nuevo acá y FeedList
// lo aplica al montar, sin esperar a que el server refresque el cache.
const KEY = "odc-post-updates";

export interface PostUpdatePatch {
  reactionCount?: number;
  reactedByMe?: boolean;
  commentTotal?: number;
}

type PostUpdates = Record<string, PostUpdatePatch>;

function readAll(): PostUpdates {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as PostUpdates;
  } catch {
    return {};
  }
}

export function recordPostUpdate(postId: string, patch: PostUpdatePatch): void {
  if (typeof window === "undefined") return;
  const all = readAll();
  all[postId] = { ...all[postId], ...patch };
  sessionStorage.setItem(KEY, JSON.stringify(all));
}

// Aplica los updates registrados a la lista del feed (por id).
export function applyPostUpdates<T extends { id: string }>(
  posts: T[],
): Array<T & Partial<PostUpdatePatch>> {
  const all = readAll();
  if (Object.keys(all).length === 0) return posts;
  return posts.map((post) =>
    all[post.id] ? { ...post, ...all[post.id] } : post,
  );
}
