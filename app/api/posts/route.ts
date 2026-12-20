import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { POST_SELECT, fetchPosts, toViewModel, type RawPostRow } from "./posts-server";

const POST_TYPES = new Set([
  "meal",
  "nap",
  "activity",
  "achievement",
  "mood",
  "announcement",
  "photo",
]);

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function GET(request: NextRequest) {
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

    const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") ?? 20) || 20, 50);
    const offset = Math.max(Number(request.nextUrl.searchParams.get("offset") ?? 0) || 0, 0);

    const { posts, hasMore } = await fetchPosts(supabase, profile, auth.user.id, limit, offset);
    return NextResponse.json({ posts, hasMore });
  } catch (error) {
    console.error("GET /api/posts", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let supabase: SupabaseClient | null = null;
  try {
    supabase = await createClient(await cookies());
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

    const form = await request.formData();
    const body = String(form.get("body") ?? "").trim();
    const type = String(form.get("type") ?? "").trim();
    const childIds = form.getAll("childIds").map(String).filter(Boolean);
    const roomId = String(form.get("roomId") ?? "").trim();
    const photos = form.getAll("photos").filter((entry): entry is File => entry instanceof File);

    if (!body) {
      return NextResponse.json({ error: "La descripción es requerida" }, { status: 400 });
    }
    if (!POST_TYPES.has(type)) {
      return NextResponse.json({ error: "Tipo de publicación inválido" }, { status: 400 });
    }
    if (childIds.length === 0 && !roomId) {
      return NextResponse.json({ error: "Elegí al menos un destinatario" }, { status: 400 });
    }
    if (childIds.length > 0 && roomId) {
      return NextResponse.json({ error: "Sala y niños son excluyentes" }, { status: 400 });
    }
    if (photos.length > MAX_PHOTOS) {
      return NextResponse.json({ error: "Máximo 4 fotos" }, { status: 400 });
    }
    for (const photo of photos) {
      if (!(photo.type in ALLOWED_PHOTO_TYPES)) {
        return NextResponse.json(
          { error: "Las fotos deben ser jpg, png o webp" },
          { status: 400 },
        );
      }
      if (photo.size > MAX_PHOTO_BYTES) {
        return NextResponse.json({ error: "Cada foto debe pesar hasta 5MB" }, { status: 400 });
      }
    }

    if (roomId) {
      const { data: room } = await supabase
        .from("rooms")
        .select("id")
        .eq("id", roomId)
        .eq("daycare_id", profile.daycare_id ?? "")
        .maybeSingle();
      if (!room) {
        return NextResponse.json({ error: "Sala inválida" }, { status: 400 });
      }
    }

    // 1) Insert del post (autor real de la sesión).
    const { data: post, error: postError } = await supabase
      .from("posts")
      .insert({ author_id: auth.user.id, room_id: roomId || null, type, body })
      .select("id")
      .single();
    if (postError || !post) {
      console.error("POST /api/posts insert", postError);
      return NextResponse.json({ error: "No se pudo publicar" }, { status: 500 });
    }
    const postId: string = post.id;

    // Cleanup todo-o-nada: borra el post y los archivos subidos (cliente admin,
    // sin depender de RLS — lección del hallazgo 2 de SPEC 11).
    const uploadedPaths: string[] = [];
    const admin = createAdminClient();
    const cleanup = async () => {
      if (uploadedPaths.length > 0) {
        await admin.storage.from("post-photos").remove(uploadedPaths);
      }
      await admin.from("post_children").delete().eq("post_id", postId);
      await admin.from("posts").delete().eq("id", postId);
    };

    // 2) Etiquetas de niños.
    if (childIds.length > 0) {
      const { error: kidsError } = await supabase
        .from("post_children")
        .insert(childIds.map((childId) => ({ post_id: postId, child_id: childId })));
      if (kidsError) {
        console.error("POST /api/posts post_children", kidsError);
        await cleanup();
        return NextResponse.json({ error: "No se pudo etiquetar a los niños" }, { status: 500 });
      }
    }

    // 3) Upload de fotos (cliente admin; path posts/{post_id}/{position}.{ext}).
    const photoRows: Array<{ post_id: string; url: string; position: number }> = [];
    for (const [position, photo] of photos.entries()) {
      const extension = ALLOWED_PHOTO_TYPES[photo.type] ?? "jpg";
      const path = `posts/${postId}/${position}.${extension}`;
      const { error: uploadError } = await admin.storage
        .from("post-photos")
        .upload(path, await photo.arrayBuffer(), { contentType: photo.type });
      if (uploadError) {
        console.error("POST /api/photos upload", position, uploadError);
        await cleanup();
        return NextResponse.json({ error: "No se pudieron subir las fotos" }, { status: 500 });
      }
      uploadedPaths.push(path);
      photoRows.push({
        post_id: postId,
        url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/post-photos/${path}`,
        position,
      });
    }

    // 4) Filas de post_photos.
    if (photoRows.length > 0) {
      const { error: photosError } = await supabase.from("post_photos").insert(photoRows);
      if (photosError) {
        console.error("POST /api/posts post_photos", photosError);
        await cleanup();
        return NextResponse.json({ error: "No se pudieron guardar las fotos" }, { status: 500 });
      }
    }

    // Post creado serializado (misma forma que GET).
    const { data: raw, error: fetchError } = await supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("id", postId)
      .single();
    if (fetchError || !raw) {
      console.error("POST /api/posts fetch", fetchError);
      return NextResponse.json({ error: "No se pudo leer el post" }, { status: 500 });
    }

    return NextResponse.json({ post: toViewModel(raw as unknown as RawPostRow) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/posts", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}
