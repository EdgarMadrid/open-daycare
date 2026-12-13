import type { PostType } from "@/data/mock-posts";

export const POST_TYPE_STYLES: Record<
  PostType,
  { label: string; bg: string; dot: string; text: string }
> = {
  achievement: {
    label: "LOGRO",
    bg: "#CFEBD8",
    dot: "#3E9B6C",
    text: "#3E9B6C",
  },
  activity: {
    label: "ACTIVIDAD",
    bg: "#C7E7F1",
    dot: "#2E89A6",
    text: "#2E89A6",
  },
  announcement: {
    label: "ANUNCIO",
    bg: "#CCD8F4",
    dot: "#4E72C8",
    text: "#4E72C8",
  },
  meal: {
    label: "COMIDA",
    bg: "#F7E7A6",
    dot: "#9A7B1E",
    text: "#9A7B1E",
  },
  nap: {
    label: "SIESTA",
    bg: "#E7DCF6",
    dot: "#7B5FC0",
    text: "#7B5FC0",
  },
  mood: {
    label: "ÁNIMO",
    bg: "#F9D2DE",
    dot: "#C56486",
    text: "#C56486",
  },
  photo: {
    label: "FOTO",
    bg: "#FBD8CC",
    dot: "#D9684A",
    text: "#D9684A",
  },
};

interface ChipProps {
  type: PostType;
}

export function Chip({ type }: ChipProps) {
  const style = POST_TYPE_STYLES[type];
  return (
    <span
      className="flex items-center gap-[7px] rounded-full px-3 py-[6px]"
      style={{ background: style.bg }}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: style.dot }} />
      <span
        className="text-xs font-extrabold tracking-[.5px]"
        style={{ color: style.text }}
      >
        {style.label}
      </span>
    </span>
  );
}
