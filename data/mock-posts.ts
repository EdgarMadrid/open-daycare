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
