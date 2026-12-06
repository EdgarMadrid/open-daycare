import type { MockPost } from "@/data/mock-posts";
import { PhotoPlaceholder } from "./PhotoPlaceholder";
import { PostCardFooter } from "./PostCardFooter";
import { PostCardHeader } from "./PostCardHeader";

interface PostCardProps {
  post: MockPost;
}

export function PostCard({ post }: PostCardProps) {
  return (
    <article className="rounded-[20px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,.5)]">
      <PostCardHeader post={post} />
      <div className="mb-[10px] text-[12.5px] text-[#A89A8B]">Para: {post.audience}</div>
      <p className="m-0 text-[15.5px] leading-[1.55] text-[#4A4038]">{post.text}</p>
      {post.photo ? <PhotoPlaceholder label={post.photo} /> : null}
      <PostCardFooter post={post} />
    </article>
  );
}
