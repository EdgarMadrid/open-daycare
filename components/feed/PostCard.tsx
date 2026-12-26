"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { audienceLabel, formatNapDuration, type PostViewModel } from "@/data/posts";
import { PhotoGrid } from "./PhotoGrid";
import { PostCardFooter } from "./PostCardFooter";
import { PostCardHeader } from "./PostCardHeader";

interface PostCardProps {
  post: PostViewModel;
  canEdit?: boolean;
  onUpdated?: (post: PostViewModel) => void;
}

// Tarjeta del feed (SPEC 17): es un link a /posts/[id]. El footer es resumen
// (N reacciones · M comentarios) — sin comentarios inline; la interacción vive
// en el detalle. Los controles del footer hacen stopPropagation/preventDefault.
export function PostCard({ post, canEdit, onUpdated }: PostCardProps) {
  // El detalle necesita el filtro actual para "Volver al feed" del parent
  // (SPEC 15): se propaga ?child= si existe.
  const childId = useSearchParams().get("child");
  return (
    <Link
      href={`/posts/${post.id}${childId ? `?child=${encodeURIComponent(childId)}` : ""}`}
      className="block rounded-[20px] border border-[#ECE0D0] bg-[#FFFDF9] px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,.5)]"
    >
      <PostCardHeader post={post} />
      <div className="mb-[10px] text-[12.5px] text-[#A89A8B]">Para: {audienceLabel(post)}</div>
      <p className="m-0 text-[15.5px] leading-[1.55] text-[#4A4038]">{post.body}</p>
      {post.type === "nap" && post.durationMinutes != null && (
        <p className="m-0 mt-1 text-[14px] font-extrabold text-[#7B5FC0]">
          Durmió {formatNapDuration(post.durationMinutes)}
        </p>
      )}
      <div className="mt-3">
        <PhotoGrid photos={post.photos} postBody={post.body} expand={false} />
      </div>
      <PostCardFooter post={post} canEdit={canEdit} onUpdated={onUpdated} />
    </Link>
  );
}
