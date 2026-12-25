"use client";

import { useState } from "react";
import type { PostViewModel } from "@/data/posts";
import { EditPostModal } from "./EditPostModal";

interface PostCardFooterProps {
  post: PostViewModel;
  canEdit?: boolean;
  onUpdated?: (post: PostViewModel) => void;
}

// Footer resumen del feed (SPEC 17): "N reacciones · M comentarios" (link
// implícito al detalle) + edición solo staff. Sin toggle de reacción ni
// comentarios inline — esas interacciones viven en /posts/[id].
export function PostCardFooter({ post, canEdit = false, onUpdated }: PostCardFooterProps) {
  const [editing, setEditing] = useState(false);

  return (
    <>
      <div className="mt-4 flex items-center gap-[18px] border-t border-[#F0E6D8] pt-[14px] text-[14px] font-bold text-[#94887B]">
        {post.reactionCount} {post.reactionCount === 1 ? "reacción" : "reacciones"}
        <span className="text-[#E0D8CC]">·</span>
        {post.commentTotal ?? post.comments.length}{" "}
        {(post.commentTotal ?? post.comments.length) === 1 ? "comentario" : "comentarios"}
        <span className="flex-1" />
        {canEdit && (
          <span
            role="button"
            tabIndex={0}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setEditing(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setEditing(true);
              }
            }}
            className="text-[14px] font-extrabold text-[#C5503A]/60 hover:text-[#C5503A]"
          >
            Editar
          </span>
        )}
      </div>
      {editing && (
        <EditPostModal
          post={post}
          onClose={() => setEditing(false)}
          onSaved={(updated) => onUpdated?.(updated)}
        />
      )}
    </>
  );
}
