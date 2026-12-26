// SPEC 13 — /api/summaries: upsert del resumen del día (staff only) y lectura
// del resumen de hoy para el modal (precarga + picker de posts de hoy).
// La RLS de daily_summaries ya limita escritura a staff; el check de rol es
// defensa en profundidad (misma filosofía que /api/activity).
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { isStaffRole } from "@/utils/roles";
import {
  dayRangeAR,
  fetchSummaryForChild,
  upsertDailySummary,
  type HighlightVM,
} from "@/data/summary";

const MAX_HIGHLIGHTS = 20;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient(await cookies());
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!profile || !isStaffRole(profile.role)) {
      return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
    }

    const childId = request.nextUrl.searchParams.get("childId");
    if (!childId) {
      return NextResponse.json({ error: "childId requerido" }, { status: 400 });
    }

    const summary = await fetchSummaryForChild(supabase, childId);
    return NextResponse.json(summary);
  } catch (error) {
    console.error("GET /api/summaries", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}

interface HighlightInput {
  title?: unknown;
  note?: unknown;
  time?: unknown;
  postId?: unknown;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient(await cookies());
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!profile || !isStaffRole(profile.role)) {
      return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
    }

    const body = (await request.json()) as {
      childId?: string;
      mood?: string | null;
      highlights?: HighlightInput[];
    };
    const childId = typeof body.childId === "string" ? body.childId : "";
    const mood =
      typeof body.mood === "string" && body.mood.trim() !== ""
        ? body.mood.trim().slice(0, 140)
        : null;
    const rawHighlights = Array.isArray(body.highlights) ? body.highlights : [];

    if (!childId) {
      return NextResponse.json({ error: "childId requerido" }, { status: 400 });
    }
    if (rawHighlights.length > MAX_HIGHLIGHTS) {
      return NextResponse.json(
        { error: `Máximo ${MAX_HIGHLIGHTS} items` },
        { status: 400 },
      );
    }

    const highlights: HighlightVM[] = [];
    for (const raw of rawHighlights) {
      const title = typeof raw.title === "string" ? raw.title.trim() : "";
      if (!title) {
        return NextResponse.json(
          { error: "Cada item necesita un título" },
          { status: 400 },
        );
      }
      const note =
        typeof raw.note === "string" && raw.note.trim() !== ""
          ? raw.note.trim().slice(0, 280)
          : null;
      const time =
        typeof raw.time === "string" && TIME_RE.test(raw.time) ? raw.time : "12:00";
      const postId =
        typeof raw.postId === "string" && raw.postId.trim() !== ""
          ? raw.postId.trim()
          : null;
      highlights.push({ title: title.slice(0, 80), note, time, postId });
    }

    // El niño debe existir (la RLS de daily_summaries exige su guardería).
    const { data: child } = await supabase
      .from("children")
      .select("id")
      .eq("id", childId)
      .maybeSingle();
    if (!child) {
      return NextResponse.json({ error: "Niño no encontrado" }, { status: 400 });
    }

    const { date } = dayRangeAR();
    await upsertDailySummary(supabase, {
      childId,
      date,
      mood,
      highlights,
      createdBy: auth.user.id,
    });
    return NextResponse.json({ ok: true, date }, { status: 201 });
  } catch (error) {
    console.error("POST /api/summaries", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}
