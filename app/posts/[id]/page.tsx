import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/AppShell";
import { PostCardHeader } from "@/components/feed/PostCardHeader";
import { PhotoGrid } from "@/components/feed/PhotoGrid";
import { PostDetailActions } from "@/components/feed/PostDetailActions";
import { PostDetailComments } from "@/components/feed/PostDetailComments";
import { createClient } from "@/utils/supabase/server";
import { fetchPostById } from "@/app/api/posts/posts-server";
import { audienceLabel } from "@/data/posts";

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ child?: string }>;
}

// Detalle de publicación (SPEC 17): ruta única para ambos roles. El guard
// decide qué se ve (404 si el post no es visible según rol) y el AppShell
// renderiza el Sidebar según el rol (el perfil se resuelve dentro, antes de
// montar el shell, para elegir la variante correcta).
export default function PostDetailPage({ params, searchParams }: PostDetailPageProps) {
  return (
    <Suspense fallback={<PostDetailFallback />}>
      <PostDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function PostDetailFallback() {
  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <p className="m-0 text-[14.5px] text-[#94887B]">Cargando…</p>
    </div>
  );
}

async function PostDetailContent({ params, searchParams }: PostDetailPageProps) {
  await io();
  const { id } = await params;
  const { child } = await searchParams;

  const supabase = await createClient(await cookies());
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("users")
    .select("role, daycare_id")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!profile) redirect("/auth/login");

  const post = await fetchPostById(supabase, profile, auth.user.id, id, 20, 0);
  if (!post) notFound();

  // "Volver al feed" por rol (determinista, no referer): staff → /,
  // parent → /family preservando ?child= si venía filtrado.
  const isParent = profile.role === "parent";
  const backHref = isParent
    ? `/family${child ? `?child=${encodeURIComponent(child)}` : ""}`
    : "/";

  return (
    <AppShell variant={isParent ? "family" : "staff"}>
      <div className="mx-auto w-full max-w-[680px] px-5 pb-20 pt-[34px] sm:px-10">
      <Link
        href={backHref}
        className="mb-[18px] flex items-center gap-[7px] text-[14px] font-bold text-[#94887B]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
        Volver al feed
      </Link>

      <article className="rounded-[22px] border border-[#ECE0D0] bg-[#FFFDF9] px-[26px] py-6 shadow-[0_6px_22px_-14px_rgba(120,90,60,.5)]">
        <PostCardHeader post={post} />
        <div className="mb-[10px] text-[13px] text-[#A89A8B]">
          Para: {audienceLabel(post)}
        </div>
        <p className="m-0 text-[16px] leading-[1.6] text-[#4A4038]">{post.body}</p>
        <div className="mt-4">
          <PhotoGrid photos={post.photos} postBody={post.body} />
        </div>
        <PostDetailActions post={post} />
      </article>
      <PostDetailComments post={post} />
        </div>
      </AppShell>
  );
}
