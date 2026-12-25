"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { recordPostUpdate } from "@/utils/post-sync";
import { avatarColorsFor, initialsFromName, type PostViewModel } from "@/data/posts";

interface PostDetailActionsProps {
  post: PostViewModel;
}

// Acciones de la tarjeta del detalle (SPEC 17): fila de reacciones con
// avatares reales (hasta 3) + "A N personas les gusta", "Me encanta"
// (toggle real optimista) y "Comentar" (foco el input sticky del bloque
// de comentarios, que vive FUERA de la tarjeta según el mockup).
export function PostDetailActions({ post }: PostDetailActionsProps) {
  const [reacted, setReacted] = useState(post.reactedByMe);
  const [count, setCount] = useState(post.reactionCount);
  // Nombres de la fila de avatares: server + mi reacción en vivo (el embed
  // `reaction_users` solo trae los primeros 3 al cargar la página).
  const [names, setNames] = useState<string[]>(post.reactionUsers ?? []);

  async function toggleReaction() {
    const next = !reacted;
    setReacted(next);
    setCount((prev) => prev + (next ? 1 : -1));

    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setReacted(!next);
      setCount((prev) => prev + (next ? -1 : 1));
      return;
    }

    // Estado en vivo de la fila de avatares: me agrego / me saco.
    const { data: profile } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", auth.user.id)
      .maybeSingle();
    const myName = profile?.full_name ?? "";
    if (myName) {
      setNames((prev) =>
        next
          ? [...new Set([myName, ...prev])].slice(0, 3)
          : prev.filter((name) => name !== myName),
      );
    }

    if (next) {
      const { error: insertError } = await supabase
        .from("reactions")
        .insert({ post_id: post.id, user_id: auth.user.id, type: "love" });
      if (insertError) {
        setReacted(false);
        setCount((prev) => prev - 1);
        if (myName) setNames((prev) => prev.filter((name) => name !== myName));
      } else {
        recordPostUpdate(post.id, { reactionCount: count + 1, reactedByMe: true });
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
        if (myName) setNames((prev) => [...new Set([myName, ...prev])].slice(0, 3));
      } else {
        recordPostUpdate(post.id, { reactionCount: count - 1, reactedByMe: false });
      }
    }
  }

  const reactionNames = names.slice(0, 3);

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
          <Icon heart fill={reacted} />
          Me encanta
        </button>
        <button
          type="button"
          onClick={() => {
            // El input vive en el bloque de comentarios (fuera de la tarjeta).
            const input = document.getElementById("comment-input");
            input?.focus();
            input?.scrollIntoView({ block: "nearest" });
          }}
          className="flex flex-1 items-center justify-center gap-[9px] rounded-[14px] border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-[13px] py-[13px] text-[15px] font-extrabold text-[#6E6359]"
        >
          <Icon comment />
          Comentar
        </button>
      </div>
    </>
  );
}

// Iconos inline del mockup (corazón relleno en activo; globo de comentario).
function Icon({ heart, fill, comment }: { heart?: boolean; fill?: boolean; comment?: boolean }) {
  if (comment) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z" />
      </svg>
    );
  }
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill={fill ? "#D9583C" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}
