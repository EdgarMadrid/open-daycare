import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  fetchPostById,
  POST_SELECT,
  toViewModel,
  type RawPostRow,
} from "../posts-server";

const POST_TYPES = new Set([
  "meal",
  "nap",
  "activity",
  "achievement",
  "mood",
  "announcement",
  "photo",
]);

// GET /api/posts/:id?commentLimit=20&commentOffset=0 — detalle del post con
// visibilidad por rol (SPEC 17); convive con el PATCH de edición.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient(await cookies());
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role, daycare_id")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!profile) {
      return NextResponse.json({ error: "Sin perfil" }, { status: 403 });
    }

    const { id } = await params;
    const url = new URL(request.url);
    const commentLimit = Math.min(
      Math.max(parseInt(url.searchParams.get("commentLimit") ?? "20", 10) || 20, 1),
      50,
    );
    const commentOffset = Math.max(
      parseInt(url.searchParams.get("commentOffset") ?? "0", 10) || 0,
      0,
    );

    const post = await fetchPostById(
      supabase,
      profile,
      auth.user.id,
      id,
      commentLimit,
      commentOffset,
    );
    if (!post) {
      return NextResponse.json({ error: "Publicación no encontrada" }, { status: 404 });
    }

    return NextResponse.json({ post, commentLimit, commentOffset });
  } catch (error) {
    console.error("GET /api/posts/[id]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}

// PATCH /api/posts/:id — solo staff: edita tipo y descripción del post.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient(await cookies());
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role, daycare_id")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!profile || profile.role === "parent") {
      return NextResponse.json({ error: "Sin permisos" }, { status: 403 });
    }

    const { id } = await params;
    const payload = (await request.json()) as { type?: string; body?: string };
    const type = String(payload.type ?? "").trim();
    const body = String(payload.body ?? "").trim();

    if (!POST_TYPES.has(type)) {
      return NextResponse.json({ error: "Tipo de publicación inválido" }, { status: 400 });
    }
    if (!body) {
      return NextResponse.json({ error: "La descripción es requerida" }, { status: 400 });
    }

    // El post debe pertenecer a la guardería del staff (por su autor).
    const { data: post } = await supabase
      .from("posts")
      .select("id, author_id")
      .eq("id", id)
      .maybeSingle();
    if (!post) {
      return NextResponse.json({ error: "Publicación no encontrada" }, { status: 404 });
    }
    const { data: author } = await supabase
      .from("users")
      .select("id")
      .eq("id", post.author_id)
      .eq("daycare_id", profile.daycare_id ?? "")
      .maybeSingle();
    if (!author) {
      return NextResponse.json({ error: "Sin permisos" }, { status: 403 });
    }

    // Update con cliente admin: posts no tiene política RLS de update
    // (patrón del repo: permisos validados a nivel handler, SPEC 12).
    const admin = createAdminClient();
    const { error: updateError } = await admin
      .from("posts")
      .update({ type, body })
      .eq("id", id);
    if (updateError) {
      console.error("PATCH /api/posts/[id]", updateError);
      return NextResponse.json({ error: "No se pudo editar" }, { status: 500 });
    }

    const { data: raw, error: fetchError } = await supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("id", id)
      .single();
    if (fetchError || !raw) {
      console.error("PATCH /api/posts/[id] fetch", fetchError);
      return NextResponse.json({ error: "No se pudo leer el post" }, { status: 500 });
    }

    return NextResponse.json({ post: toViewModel(raw as unknown as RawPostRow, auth.user.id) });
  } catch (error) {
    console.error("PATCH /api/posts/[id]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}
