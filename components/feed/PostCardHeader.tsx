"use client";

import { formatRelativeTime, initialsFromName, avatarColorsFor, type PostViewModel } from "@/data/posts";
import { Avatar } from "@/components/ui/Avatar";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";

interface PostCardHeaderProps {
  post: PostViewModel;
}

export function PostCardHeader({ post }: PostCardHeaderProps) {
  // Tiempo relativo calculado en cliente (sin ticker); el label difiere por
  // segundos entre server y cliente — suppressHydrationWarning en el span.
  const time = formatRelativeTime(post.publishedAt, new Date());

  const initials = initialsFromName(post.authorName);
  const { bg, text } = avatarColorsFor(post.authorName);

  return (
    <div className="mb-[14px] flex items-center gap-3">
      {post.type === "announcement" && post.childrenNames.length === 0 ? (
        <span
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full"
          style={{ background: "#CCD8F4", color: "#4E72C8" }}
        >
          <Icon name="megaphone" size={20} />
        </span>
      ) : (
        <Avatar initials={initials} bg={bg} text={text} size={44} fontSize={17} />
      )}
      <div className="flex-1">
        <div className="font-(family-name:--font-fredoka) text-[16.5px] font-semibold text-[#3F362E]">
          {post.authorName}
        </div>
        <div className="text-[12.5px] text-[#A89A8B]" suppressHydrationWarning>
          {time}
        </div>
      </div>
      <Chip type={post.type} />
    </div>
  );
}
