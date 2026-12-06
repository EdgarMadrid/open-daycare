interface AvatarProps {
  initials: string;
  bg: string;
  text: string;
  size?: number;
  fontSize?: number;
}

export function Avatar({ initials, bg, text, size = 38, fontSize = 16 }: AvatarProps) {
  return (
    <span
      className="flex flex-none items-center justify-center rounded-full font-(family-name:--font-fredoka) font-semibold"
      style={{ width: size, height: size, background: bg, color: text, fontSize }}
    >
      {initials}
    </span>
  );
}
