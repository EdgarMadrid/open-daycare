import { createClient } from "@/utils/supabase/client";

export interface Commenter {
  id: string;
  name: string;
  role: string | null;
}

// Datos del usuario que comenta (nombre/rol para el optimista). Compartido
// por el input del feed y el input sticky del detalle (SPEC 17).
export async function getCommenter(): Promise<Commenter | null> {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: profile } = await supabase
    .from("users")
    .select("full_name, role")
    .eq("id", auth.user.id)
    .maybeSingle();
  return {
    id: auth.user.id,
    name: profile?.full_name ?? "Vos",
    role: profile?.role ?? null,
  };
}

// Insert real del comentario; null si falla (el caller hace rollback).
export async function insertComment(
  postId: string,
  authorId: string,
  body: string,
): Promise<{ id: string; createdAt: string } | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("comments")
    .insert({ post_id: postId, author_id: authorId, body })
    .select("id, author_id, body, created_at")
    .single();
  if (error || !data) return null;
  return { id: data.id, createdAt: data.created_at };
}
