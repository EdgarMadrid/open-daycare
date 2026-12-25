"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { createClient } from "@/utils/supabase/client";
import { getCommenter, insertComment, type Commenter } from "@/utils/comment-submit";
import {
  avatarColorsFor,
  formatRelativeTime,
  initialsFromName,
  type PostCommentVM,
  type PostViewModel,
} from "@/data/posts";

const PAGE_SIZE = 20;

interface PostDetailInteractionsProps {
  post: PostViewModel;
}

// Etiqueta de rol del autor de comentario (mockup: "· mamá / · maestra").
function roleLabel(role: string | null): string | null {
  if (role === "parent") return "familia";
  if (role === "staff") return "maestra";
  if (role === "admin") return "dirección";
  return null;
}

// Interacciones del detalle (SPEC 17): fila de reacciones con avatares reales,
// "Me encanta" (toggle real, optimista), "Comentar" (foco el input), lista de
// comentarios paginada (20/página, "Cargar más") e input sticky optimista.
// Solo lectura + interacciones: sin editar/eliminar acá (viven en el feed).
export function PostDetailInteractions({ post }: PostDetailInteractionsProps) {
  const [reacted, setReacted] = useState(post.reactedByMe);
  const [count, setCount] = useState(post.reactionCount);
  const [comments, setComments] = useState<PostCommentVM[]>(post.comments);
  const [total, setTotal] = useState(post.commentTotal ?? post.comments.length);
  const [loadingMore, setLoadingMore] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [commenter, setCommenter] = useState<Commenter | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getCommenter().then(setCommenter);
  }, []);

  // Paginación desde GET /api/posts/[id] (dedupe por id por si el feed
  // insertó uno nuevo entre páginas).
  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/posts/${post.id}?commentLimit=${PAGE_SIZE}&commentOffset=${comments.length}`,
      );
      if (res.ok) {
        const data = (await res.json()) as {
          post: { comments: PostCommentVM[]; commentTotal?: number };
        };
        setTotal(data.post.commentTotal ?? total);
        setComments((prev) => {
          const seen = new Set(prev.map((comment) => comment.id));
          return [...prev, ...data.post.comments.filter((c) => !seen.has(c.id))];
        });
      }
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleReaction() {
    const next = !reacted;
    setReacted(next);
    setCount((prev) => prev + (next ? 1 : -1));

    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setReacted(!next);
      setCount((prev) => prev + (next ? -1 : 1));
      return;
    }

    if (next) {
      const { error: insertError } = await supabase
        .from("reactions")
        .insert({ post_id: post.id, user_id: auth.user.id, type: "love" });
      if (insertError) {
        setReacted(false);
        setCount((prev) => prev - 1);
      }
    } else {
      const { error: deleteError } = await supabase
        .from("reactions")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", auth.user.id);
      if (deleteError) {
        setReacted(true);
        setCount((prev) => prev + 1);
      }
    }
  }

  async function submit() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);

    const commenter: Commenter | null = await getCommenter();
    if (!commenter) {
      setSending(false);
      setError("Sesión expirada");
      return;
    }

    const optimistic: PostCommentVM = {
      id: `optimistic-${Date.now()}`,
      authorId: commenter.id,
      authorName: commenter.name,
      authorRole: commenter.role,
      body,
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);
    setTotal((prev) => prev + 1);
    setDraft("");

    const inserted = await insertComment(post.id, commenter.id, body);
    if (!inserted) {
      setComments((prev) => prev.filter((comment) => comment.id !== optimistic.id));
      setTotal((prev) => prev - 1);
      setDraft(body);
      setError("No se pudo enviar el comentario");
      setSending(false);
      return;
    }

    setComments((prev) =>
      prev.map((comment) =>
        comment.id === optimistic.id
          ? { ...optimistic, id: inserted.id, createdAt: inserted.createdAt }
          : comment,
      ),
    );
    setSending(false);
  }

  // Atajo opcional: /posts/[id]?focus=comment enfoca el input.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("focus") === "comment") {
      inputRef.current?.focus();
    }
  }, []);

  const hasMore = comments.length < total;
  const reactionNames = (post.reactionUsers ?? []).slice(0, 3);

  return (
    <>
      <div className="mt-[18px] flex items-center gap-[10px] text-[14px] text-[#94887B]">
        <span className="flex">
          {reactionNames.map((name, index) => {
            const { bg, text } = avatarColorsFor(name);
            return (
              <span
                key={name + index}
                className="-ml-[9px] flex h-[24px] w-[24px] items-center justify-center rounded-full text-[10px] font-semibold first:ml-0"
                style={{
                  background: bg,
                  color: text,
                  border: "2px solid #FFFDF9",
                }}
                title={name}
              >
                {initialsFromName(name)}
              </span>
            );
          })}
        </span>
        A {count} {count === 1 ? "persona le gusta" : "personas les gusta"}
      </div>

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={toggleReaction}
          aria-pressed={reacted}
          className="flex flex-1 items-center justify-center gap-[9px] rounded-[14px] border-[1.5px] px-[13px] py-[13px] text-[15px] font-extrabold"
          style={
            reacted
              ? { borderColor: "#F2A78E", background: "#FBD8CC", color: "#D9583C" }
              : { borderColor: "#ECE0D0", background: "#FFFDF9", color: "#6E6359" }
          }
        >
          <Icon name="heart" size={19} fill={reacted ? "#D9583C" : "none"} />
          Me encanta
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.focus()}
          className="flex flex-1 items-center justify-center gap-[9px] rounded-[14px] border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-[13px] py-[13px] text-[15px] font-extrabold text-[#6E6359]"
        >
          <Icon name="comment" size={18} />
          Comentar
        </button>
      </div>

      <div className="mt-6 border-t border-[#F0E6D8] pt-4">
        <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
          COMENTARIOS · {total}
        </div>
        <div className="mb-[18px] flex flex-col gap-[14px]">
          {comments.map((comment) => {
            const initials = initialsFromName(comment.authorName);
            const { bg, text } = avatarColorsFor(comment.authorName);
            const role = roleLabel(comment.authorRole ?? null);
            return (
              <div key={comment.id} className="flex items-start gap-3">
                <Avatar initials={initials} bg={bg} text={text} size={38} fontSize={15} />
                <div className="min-w-0 flex-1 rounded-[14px] border border-[#ECE0D0] bg-[#FFFDF9] px-[15px] py-3">
                  <div className="mb-[3px] flex items-baseline gap-2">
                    <span className="truncate text-[14px] font-extrabold text-[#3F362E]">
                      {comment.authorName}
                    </span>
                    {role && <span className="text-[12px] text-[#A89A8B]">· {role}</span>}
                    <span className="flex-1" />
                    <span className="text-[12px] text-[#A89A8B]" suppressHydrationWarning>
                      {formatRelativeTime(comment.createdAt, new Date())}
                    </span>
                  </div>
                  <p className="m-0 text-[14.5px] leading-[1.45] text-[#4A4038]">{comment.body}</p>
                </div>
              </div>
            );
          })}
        </div>
        {hasMore && (
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="mb-[18px] text-[13.5px] font-bold text-[#94887B] disabled:opacity-50"
          >
            {loadingMore ? "Cargando…" : "Cargar más"}
          </button>
        )}
        {error && <p className="mb-2 text-[13px] font-bold text-red-500">{error}</p>}
        <div className="sticky bottom-0 flex items-center gap-3 bg-[#F6ECDF] py-2">
          <Avatar
            initials={commenter ? initialsFromName(commenter.name) : "·"}
            bg={commenter ? avatarColorsFor(commenter.name).bg : "#EADFD0"}
            text={commenter ? avatarColorsFor(commenter.name).text : "#94887B"}
            size={38}
            fontSize={15}
          />
          <input
            ref={inputRef}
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
            className="min-w-0 flex-1 rounded-[14px] border-[1.5px] border-[#ECE0D0] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim() || sending}
            aria-label="Enviar comentario"
            className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-[14px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white disabled:opacity-50"
          >
            <Icon name="send" size={20} />
          </button>
        </div>
      </div>
    </>
  );
}
