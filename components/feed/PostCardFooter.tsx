"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { createClient } from "@/utils/supabase/client";
import type { PostViewModel } from "@/data/posts";
import { CommentsSection } from "./CommentsSection";
import { EditPostModal } from "./EditPostModal";

interface PostCardFooterProps {
  post: PostViewModel;
  canEdit?: boolean;
  onUpdated?: (post: PostViewModel) => void;
}

// Toggle ❤️ optimista (insert/delete de reactions con browser client) +
// expansión de comentarios inline + edición (solo staff).
export function PostCardFooter({ post, canEdit = false, onUpdated }: PostCardFooterProps) {
  const [reacted, setReacted] = useState(post.reactedByMe);
  const [count, setCount] = useState(post.reactionCount);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [editing, setEditing] = useState(false);

  async function toggleReaction() {
    const next = !reacted;
    // Optimista con rollback.
    setReacted(next);
    setCount((prev) => prev + (next ? 1 : -1));

    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setReacted(!next);
      setCount((prev) => prev + (next ? -1 : 1));
      return;
    }

    if (next) {
      const { error } = await supabase
        .from("reactions")
        .insert({ post_id: post.id, user_id: auth.user.id, type: "love" });
      if (error) {
        setReacted(false);
        setCount((prev) => prev - 1);
      }
    } else {
      const { error } = await supabase
        .from("reactions")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", auth.user.id);
      if (error) {
        setReacted(true);
        setCount((prev) => prev + 1);
      }
    }
  }

  return (
    <>
      <div className="mt-4 flex items-center gap-[18px] border-t border-[#F0E6D8] pt-[14px]">
        <button
          type="button"
          onClick={toggleReaction}
          aria-pressed={reacted}
          className="flex items-center gap-[7px] text-[14px] font-bold"
          style={{ color: reacted ? "#E0654A" : "#94887B" }}
        >
          <Icon name="heart" size={19} fill={reacted ? "#E0654A" : "none"} />
          {count}
        </button>
        <button
          type="button"
          onClick={() => setCommentsExpanded((prev) => !prev)}
          className="flex items-center gap-[7px] text-[14px] font-bold text-[#94887B]"
        >
          <Icon name="comment" size={18} />
          {post.comments.length}
        </button>
        <span className="flex-1" />
        {canEdit && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-[14px] font-extrabold text-[#C5503A]/60 hover:text-[#C5503A]"
          >
            Editar
          </button>
        )}
      </div>
      <CommentsSection post={post} expanded={commentsExpanded} />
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
