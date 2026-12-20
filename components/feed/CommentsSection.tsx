"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { createClient } from "@/utils/supabase/client";
import {
  avatarColorsFor,
  formatRelativeTime,
  initialsFromName,
  type PostCommentVM,
  type PostViewModel,
} from "@/data/posts";

interface CommentsSectionProps {
  post: PostViewModel;
  expanded: boolean;
}

// Lista inline de comentarios (1 nivel) + input con insert optimista.
export function CommentsSection({ post, expanded }: CommentsSectionProps) {
  // Los comentarios vienen del post (datos reales); las mutaciones locales son
  // solo del insert optimista — no se resincronizan con useEffect.
  const [comments, setComments] = useState<PostCommentVM[]>(post.comments);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);

    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setSending(false);
      setError("Sesión expirada");
      return;
    }

    const { data: profile } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", auth.user.id)
      .maybeSingle();

    const optimistic: PostCommentVM = {
      id: `optimistic-${Date.now()}`,
      authorId: auth.user.id,
      authorName: profile?.full_name ?? "Vos",
      body,
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);
    setDraft("");

    const { data, error: insertError } = await supabase
      .from("comments")
      .insert({ post_id: post.id, author_id: auth.user.id, body })
      .select("id, author_id, body, created_at")
      .single();

    if (insertError || !data) {
      // Rollback optimista.
      setComments((prev) => prev.filter((comment) => comment.id !== optimistic.id));
      setDraft(body);
      setError("No se pudo enviar el comentario");
      setSending(false);
      return;
    }

    setComments((prev) =>
      prev.map((comment) =>
        comment.id === optimistic.id
          ? {
              ...optimistic,
              id: data.id,
              createdAt: data.created_at,
              authorName: profile?.full_name ?? "Vos",
            }
          : comment,
      ),
    );
    setSending(false);
  }

  if (!expanded) return null;

  return (
    <div className="mt-3 border-t border-[#F0E6D8] pt-3">
      {comments.map((comment) => {
        const initials = initialsFromName(comment.authorName);
        const { bg, text } = avatarColorsFor(comment.authorName);
        return (
          <div key={comment.id} className="mb-3 flex items-start gap-[10px]">
            <Avatar initials={initials} bg={bg} text={text} size={30} fontSize={12} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="truncate text-[13.5px] font-bold text-[#3F362E]">
                  {comment.authorName}
                </span>
                <span
                  className="text-[11.5px] text-[#A89A8B]"
                  suppressHydrationWarning
                >
                  {formatRelativeTime(comment.createdAt, new Date())}
                </span>
              </div>
              <p className="m-0 text-[14px] leading-[1.45] text-[#4A4038]">{comment.body}</p>
            </div>
          </div>
        );
      })}
      {error && <p className="mb-2 text-[13px] font-bold text-red-500">{error}</p>}
      <div className="flex items-center gap-2">
        <input
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Escribí un comentario…"
          className="min-w-0 flex-1 rounded-full border-[1.5px] border-[#EADFD0] bg-white px-4 py-2 text-[14px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim() || sending}
          aria-label="Enviar comentario"
          className="flex h-[36px] w-[36px] flex-none items-center justify-center rounded-full bg-[#FBE3D8] text-[#E0654A] disabled:opacity-50"
        >
          <Icon name="send" size={16} />
        </button>
      </div>
    </div>
  );
}
