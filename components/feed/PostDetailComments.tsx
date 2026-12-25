"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { getCommenter, insertComment, type Commenter } from "@/utils/comment-submit";
import { recordPostUpdate } from "@/utils/post-sync";
import {
  avatarColorsFor,
  formatRelativeTime,
  initialsFromName,
  type PostCommentVM,
  type PostViewModel,
} from "@/data/posts";

const PAGE_SIZE = 20;

interface PostDetailCommentsProps {
  post: PostViewModel;
}

// Etiqueta de rol del autor de comentario (mockup: "· mamá / · maestra").
function roleLabel(role: string | null): string | null {
  if (role === "parent") return "familia";
  if (role === "staff") return "maestra";
  if (role === "admin") return "dirección";
  return null;
}

// Bloque de comentarios del detalle (SPEC 17), FUERA de la tarjeta según el
// mockup: heading "COMENTARIOS · N", lista (autor + rol + hora + cuerpo en
// burbuja) con paginación 20/página "Cargar más", e input sticky con avatar
// del usuario y envío optimista con rollback.
export function PostDetailComments({ post }: PostDetailCommentsProps) {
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

  // Paginación desde GET /api/posts/[id] (dedupe por id por si llegó un
  // comentario nuevo entre páginas).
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

  async function submit() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);

    const who: Commenter | null = await getCommenter();
    if (!who) {
      setSending(false);
      setError("Sesión expirada");
      return;
    }

    const optimistic: PostCommentVM = {
      id: `optimistic-${Date.now()}`,
      authorId: who.id,
      authorName: who.name,
      authorRole: who.role,
      body,
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);
    setTotal((prev) => prev + 1);
    setDraft("");

    const inserted = await insertComment(post.id, who.id, body);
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
    recordPostUpdate(post.id, { commentTotal: total + 1 });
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

  return (
    <>
      <div className="mb-[14px] mt-6 text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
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
          id="comment-input"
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
    </>
  );
}
