// SPEC 14 — GET /api/activity: feed de actividad (staff only).
// Paginación real sobre activity_events; RLS filtra por guardería y el check
// de rol es defensa en profundidad.
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { isStaffRole } from "@/utils/roles";
import { fetchActivity } from "@/data/activity";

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

    const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") ?? 20) || 20, 50);
    const offset = Math.max(Number(request.nextUrl.searchParams.get("offset") ?? 0) || 0, 0);

    const { events, hasMore } = await fetchActivity(supabase, limit, offset);
    return NextResponse.json({ events, hasMore });
  } catch (error) {
    console.error("GET /api/activity", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado" },
      { status: 500 },
    );
  }
}
