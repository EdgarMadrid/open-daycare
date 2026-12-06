import type { MockPost } from "@/data/mock-posts";
import { Avatar } from "@/components/ui/Avatar";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";

interface PostCardHeaderProps {
  post: MockPost;
}

export function PostCardHeader({ post }: PostCardHeaderProps) {
  return (
    <div className="mb-[14px] flex items-center gap-3">
      {post.initials ? (
        <Avatar
          initials={post.initials}
          bg={post.avatarColor}
          text={post.avatarTextColor}
          size={44}
          fontSize={17}
        />
      ) : (
        <span
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full"
          style={{ background: post.avatarColor, color: post.avatarTextColor }}
        >
          <Icon name="megaphone" size={20} />
        </span>
      )}
      <div className="flex-1">
        <div className="font-(family-name:--font-fredoka) text-[16.5px] font-semibold text-[#3F362E]">
          {post.child ?? "Anuncio general"}
        </div>
        <div className="text-[12.5px] text-[#A89A8B]">
          {post.time} · {post.meta}
        </div>
      </div>
      <Chip type={post.type} />
    </div>
  );
}
