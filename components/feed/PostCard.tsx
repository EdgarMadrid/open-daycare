"use client";

import { audienceLabel, type PostViewModel } from "@/data/posts";
import { PhotoGrid } from "./PhotoGrid";
import { PostCardFooter } from "./PostCardFooter";
import { PostCardHeader } from "./PostCardHeader";

interface PostCardProps {
  post: PostViewModel;
  canEdit?: boolean;
  onUpdated?: (post: PostViewModel) => void;
}

export function PostCard({ post, canEdit, onUpdated }: PostCardProps) {
  return (
    <article className="rounded-[20px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,.5)]">
      <PostCardHeader post={post} />
      <div className="mb-[10px] text-[12.5px] text-[#A89A8B]">Para: {audienceLabel(post)}</div>
      <p className="m-0 text-[15.5px] leading-[1.55] text-[#4A4038]">{post.body}</p>
      <div className="mt-3">
        <PhotoGrid photos={post.photos} postBody={post.body} />
      </div>
      <PostCardFooter post={post} canEdit={canEdit} onUpdated={onUpdated} />
    </article>
  );
}
