// View model compartido del feed (SPEC 12). Reemplaza el rol de mock-posts en
// el home; los mocks permanecen para las pantallas aún no migradas.
import type { PostType } from "@/data/post-type";

export interface PostPhotoVM {
  id: string;
  url: string;
  position: number;
}

export interface PostCommentVM {
  id: string;
  authorId: string;
  authorName: string;
  authorRole?: string | null; // rol del autor (detalle, SPEC 17)
  body: string;
  createdAt: string; // ISO
}

export interface PostViewModel {
  id: string;
  authorId: string;
  authorName: string;
  type: PostType; // mismos ids del modal; el enum incluye "mood" (desvío registrado)
  body: string;
  durationMinutes: number | null; // solo posts nap (SPEC 13)
  publishedAt: string; // ISO
  roomName: string | null; // solo posts de una sala
  roomsNames: string[]; // posts multi-sala
  childrenNames: string[]; // etiquetados
  photos: PostPhotoVM[];
  reactionCount: number;
  reactedByMe: boolean;
  reactionUsers?: string[]; // full_name de hasta 3 usuarios que reaccionaron
  commentTotal?: number; // total real de comentarios (detalle, SPEC 17)
  comments: PostCommentVM[];
}

// Iniciales del nombre real ("Eduardo Madrid" → "EM"; una palabra → 2 letras).
export function initialsFromName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "·";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Color derivado del nombre (misma paleta de los niños, determinística).
const PALETTE: Array<[string, string]> = [
  ["#A9D9E8", "#1F7A93"],
  ["#F4B8CC", "#C44A7A"],
  ["#B9DEC4", "#3E8B62"],
  ["#F4DC8E", "#9A7B1E"],
  ["#C9B6E8", "#7B5FC0"],
  ["#A9C7E8", "#1F7A93"],
  ["#F2937A", "#8A3A28"],
  ["#CCD8F4", "#4E72C8"],
];

export function avatarColorsFor(seed: string): { bg: string; text: string } {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, text] = PALETTE[hash % PALETTE.length];
  return { bg, text };
}

const MONTHS_ES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const pad = (n: number) => String(n).padStart(2, "0");

// Tiempo relativo es-AR: "ahora"; "hace N min"; "hace N h"; "Ayer HH:MM"
// (mismo día calendario de ayer); resto: "DD/MM/AAAA" — o, si >48h y ≤7d,
// "DD de MES, HH:MM". Calculado en cliente; sin ticker.
export function formatRelativeTime(iso: string, now: Date): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24 && diffMs < 48 * 3_600_000) return `hace ${hours} h`;

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const yesterday = new Date(startOfDay(now).getTime() - 86_400_000);
  if (startOfDay(date).getTime() === yesterday.getTime()) {
    return `Ayer ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  if (diffMs <= 7 * 86_400_000) {
    return `${date.getDate()} de ${MONTHS_ES[date.getMonth()]}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

// ---- Mapeo DB → VM (filas crudas de la query de GET /api/posts) ----

// Forma cruda esperada del select anidado (con casting mínimo).
export interface PostRowLike {
  id: string;
  author_id: string;
  type: string;
  body: string;
  duration_minutes: number | null;
  published_at: string;
  room_name: string | null;
  author_name: string | null;
  post_children: Array<{ children: { full_name: string } | null }> | null;
  post_rooms: Array<{ rooms: { name: string } | null } | null> | null;
  post_photos: Array<Pick<PostPhotoVM, "id" | "url" | "position">> | null;
  reactions: Array<{ count: number }> | null;
  my_reaction: Array<{ user_id: string }> | null;
  reaction_users?: Array<{ user_id: string; users: { full_name: string } | null } | null> | null;
  comments: Array<{
    id: string;
    author_id: string;
    body: string;
    created_at: string;
    author_name: string | null;
    author_role?: string | null;
  }> | null;
}

export function mapPostRow(row: PostRowLike, viewerId: string): PostViewModel {
  const authorName = row.author_name ?? "Usuario";
  return {
    id: row.id,
    authorId: row.author_id,
    authorName,
    type: row.type as PostType,
    body: row.body,
    durationMinutes: row.duration_minutes ?? null,
    publishedAt: row.published_at,
    roomName: row.room_name,
    roomsNames: (row.post_rooms ?? [])
      .map((link) => link?.rooms?.name)
      .filter((name): name is string => Boolean(name)),
    childrenNames: (row.post_children ?? [])
      .map((link) => link.children?.full_name)
      .filter((name): name is string => Boolean(name)),
    photos: (row.post_photos ?? []).map((photo) => ({
      id: photo.id,
      url: photo.url,
      position: photo.position,
    })),
    reactionCount: row.reactions?.[0]?.count ?? 0,
    // reactedByMe es del usuario de la sesión: el embed my_reaction trae los
    // user_ids de TODAS las reacciones — hay que filtrar por viewerId
    // (antes length > 0 marcaba el corazón activo por reacciones ajenas).
    reactedByMe: (row.my_reaction ?? []).some(
      (reaction) => reaction.user_id === viewerId,
    ),
    reactionUsers: (row.reaction_users ?? [])
      .map((reaction) => reaction?.users?.full_name)
      .filter((name): name is string => Boolean(name)),
    comments: (row.comments ?? []).map((comment) => ({
      id: comment.id,
      authorId: comment.author_id,
      authorName: comment.author_name ?? "Usuario",
      authorRole: comment.author_role ?? null,
      body: comment.body,
      createdAt: comment.created_at,
    })),
  };
}

// Duración de siesta (SPEC 13): "1h 30", "45 min" (null → null).
export function formatNapDuration(minutes: number | null): string | null {
  if (minutes == null) return null;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}`;
  if (hours > 0) return `${hours}h`;
  return `${mins} min`;
}

// Audiencia: "toda la sala {nombre}" o "familias de …" (1 niño → singular).
export function audienceLabel(post: PostViewModel): string {
  if (post.roomName) return `toda la sala ${post.roomName}`;
  if (post.roomsNames.length === 1) return `toda la sala ${post.roomsNames[0]}`;
  if (post.roomsNames.length > 1) return `salas ${post.roomsNames.join(", ")}`;
  const names = post.childrenNames.map((name) => name.split(/\s+/)[0]);
  if (names.length === 0) return "toda la guardería";
  if (names.length === 1) return `familia de ${names[0]}`;
  return `familias de ${names.join(", ")}`;
}
