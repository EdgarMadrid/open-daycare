import type { MockPost } from "@/data/mock-posts";
import { Icon } from "@/components/ui/Icon";

interface PostCardFooterProps {
  post: MockPost;
}

export function PostCardFooter({ post }: PostCardFooterProps) {
  return (
    <div className="mt-4 flex items-center gap-[18px] border-t border-[#F0E6D8] pt-[14px]">
      <span className="flex items-center gap-[7px] text-[14px] leading-[normal] font-bold text-[#E0654A]">
        <Icon name="heart" size={19} fill="#E0654A" />
        {post.hearts}
      </span>
      <a
        href="/detalle-publicacion"
        className="flex items-center gap-[7px] text-[14px] leading-[normal] font-bold text-[#94887B]"
      >
        <Icon name="comment" size={18} />
        {post.comments}
      </a>
      <span className="flex-1" />
      <a href="/crear-publicacion" className="text-[14px] leading-[normal] font-extrabold text-[#C5503A]">
        Editar
      </a>
    </div>
  );
}
