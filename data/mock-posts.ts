import type { MockKid } from "@/data/mock-kids";

export type PostType =
  | "achievement"
  | "activity"
  | "announcement"
  | "meal"
  | "nap"
  | "mood"
  | "photo";

export interface MockPost {
  id: string;
  child: string | null;
  initials: string;
  avatarColor: string;
  avatarTextColor: string;
  time: string;
  meta: string;
  type: PostType;
  audience: string;
  text: string;
  photo?: string;
  hearts: number;
  comments: number;
}

export interface NewPostInput {
  kidIds: string[]; // ids de MOCK_KIDS; [] si "Toda la sala"
  wholeRoom: boolean; // true = pill "Toda la sala" activa
  type: PostType; // preseleccionado "meal"
  text: string; // descripción (trim)
  photoCount: number; // tiles de foto agregados (0–4)
}

export const MOCK_POSTS: MockPost[] = [
  {
    id: "post-logro-mateo",
    child: "Mateo",
    initials: "M",
    avatarColor: "#A9D9E8",
    avatarTextColor: "#1F7A93",
    time: "14:20",
    meta: "publicado por vos",
    type: "achievement",
    audience: "familia de Mateo",
    text: "¡Usó el orinal solito por primera vez! Estaba feliz de contárselo a todos. Un gran paso.",
    hearts: 3,
    comments: 1,
  },
  {
    id: "post-actividad-mateo",
    child: "Mateo",
    initials: "M",
    avatarColor: "#A9D9E8",
    avatarTextColor: "#1F7A93",
    time: "09:40",
    meta: "publicado por vos",
    type: "activity",
    audience: "familia de Mateo",
    text: "Pintamos con témperas esta mañana. Mateo eligió el azul para todo y se concentró un montón mezclando colores.",
    photo: "Foto · pintando con témperas",
    hearts: 5,
    comments: 2,
  },
  {
    id: "post-anuncio-general",
    child: null,
    initials: "",
    avatarColor: "#CCD8F4",
    avatarTextColor: "#4E72C8",
    time: "07:50",
    meta: "publicado por vos",
    type: "announcement",
    audience: "toda la sala",
    text: "El viernes salimos al parque por la mañana. Recuerden mandar gorra y una botellita de agua.",
    hearts: 8,
    comments: 0,
  },
];

// Mapea los datos del modal "Nueva publicación" a un MockPost (patrón de SPEC 05/06).
export function buildMockPost(
  input: NewPostInput,
  kidsById: Record<string, MockKid>,
): MockPost {
  const kids = input.kidIds
    .map((id) => kidsById[id])
    .filter((kid): kid is MockKid => Boolean(kid));
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const wholeRoom = input.wholeRoom || kids.length === 0;
  const child = wholeRoom ? null : kids.map((kid) => kid.firstName).join(", ");
  const [initials, avatarColor, avatarTextColor] = wholeRoom
    ? ["C", "#F2937A", "#FFFFFF"]
    : [kids[0].initials, kids[0].avatarColor, kids[0].avatarTextColor];

  const audience = wholeRoom
    ? "toda la sala Soles"
    : kids.length === 1
      ? `familia de ${kids[0].firstName}`
      : `familias de ${kids.map((kid) => kid.firstName).join(", ")}`;

  const text = input.text.trim();
  const photo =
    input.photoCount > 0
      ? `Foto · ${text.slice(0, 40).trimEnd()}${text.length > 40 ? "…" : ""}`
      : undefined;

  return {
    id: `post-${now.getTime()}`,
    child,
    initials,
    avatarColor,
    avatarTextColor,
    time,
    meta: "publicado por vos",
    type: input.type,
    audience,
    text,
    photo,
    hearts: 0,
    comments: 0,
  };
}
