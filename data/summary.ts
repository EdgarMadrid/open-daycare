// Resumen del día (SPEC 13). Server-side: conteos desde posts etiquetados
// (una query) + fila daily_summaries de hoy + posts de hoy para el picker.
// El día es calendario AR (offset fijo −03) — helper dayRangeAR.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PostType } from "@/data/post-type";

export interface HighlightVM {
  title: string;
  note: string | null;
  time: string; // "HH:MM"
  postId: string | null;
}

export interface DayStats {
  meals: number;
  napMinutes: number;
  moments: number;
}

export interface DailySummaryVM {
  mood: string | null;
  highlights: HighlightVM[];
  date: string;
}

export interface SummaryForChild {
  child: { id: string; name: string };
  stats: DayStats;
  summary: DailySummaryVM | null;
  todaysPosts: Array<{ id: string; type: PostType; body: string; time: string }>;
}

// Rango de "hoy" en America/Argentina/Buenos_Aires (offset fijo −03).
// Devuelve la fecha local YYYY-MM-DD y el intervalo UTC [inicio, fin).
export function dayRangeAR(now: Date = new Date()): {
  date: string;
  startUtc: string;
  endUtc: string;
} {
  const arDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(now); // YYYY-MM-DD
  const startMs = Date.parse(`${arDate}T00:00:00-03:00`);
  const startUtc = new Date(startMs).toISOString();
  const endUtc = new Date(startMs + 86_400_000).toISOString();
  return { date: arDate, startUtc, endUtc };
}

// Hora AR "HH:MM" de un instante UTC.
export function arTimeOf(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return parts;
}

const MOMENT_TYPES: Array<PostType> = ["activity", "achievement", "photo"];

interface TodayPostRow {
  id: string;
  type: PostType;
  body: string;
  published_at: string;
  duration_minutes: number | null;
  post_children: Array<{ child_id: string }> | null;
}

export async function fetchSummaryForChild(
  supabase: SupabaseClient,
  childId: string,
): Promise<SummaryForChild> {
  const { date, startUtc, endUtc } = dayRangeAR();

  const { data: childRow, error: childError } = await supabase
    .from("children")
    .select("id, full_name")
    .eq("id", childId)
    .maybeSingle();
  if (childError) throw new Error(childError.message);
  if (!childRow) throw new Error("Niño no encontrado");

  // Una query: posts etiquetados al niño publicados hoy (AR).
  const { data: postRows, error: postsError } = await supabase
    .from("posts")
    .select("id, type, body, published_at, duration_minutes, post_children!inner(child_id)")
    .eq("post_children.child_id", childId)
    .gte("published_at", startUtc)
    .lt("published_at", endUtc)
    .order("published_at", { ascending: false })
    .limit(50);
  if (postsError) throw new Error(postsError.message);

  const rows = (postRows ?? []) as unknown as TodayPostRow[];
  const stats: DayStats = {
    meals: rows.filter((row) => row.type === "meal").length,
    napMinutes: rows.reduce(
      (sum, row) => sum + (row.type === "nap" ? (row.duration_minutes ?? 0) : 0),
      0,
    ),
    moments: rows.filter((row) => MOMENT_TYPES.includes(row.type)).length,
  };

  const { data: summaryRow, error: summaryError } = await supabase
    .from("daily_summaries")
    .select("mood, highlights, summary_date")
    .eq("child_id", childId)
    .eq("summary_date", date)
    .maybeSingle();
  if (summaryError) throw new Error(summaryError.message);

  const summary: DailySummaryVM | null = summaryRow
    ? {
        mood: summaryRow.mood ?? null,
        highlights: (summaryRow.highlights ?? []) as HighlightVM[],
        date: summaryRow.summary_date,
      }
    : null;

  return {
    child: { id: childRow.id, name: childRow.full_name },
    stats,
    summary,
    todaysPosts: rows.map((row) => ({
      id: row.id,
      type: row.type,
      body: row.body,
      time: arTimeOf(row.published_at),
    })),
  };
}

// Upsert de la fila del día (RLS ya limita a staff; el handler valida igual).
export async function upsertDailySummary(
  supabase: SupabaseClient,
  input: {
    childId: string;
    date: string;
    mood: string | null;
    highlights: HighlightVM[];
    createdBy: string;
  },
): Promise<void> {
  const { error } = await supabase.from("daily_summaries").upsert(
    {
      child_id: input.childId,
      summary_date: input.date,
      mood: input.mood,
      highlights: input.highlights,
      created_by: input.createdBy,
    },
    { onConflict: "child_id,summary_date" },
  );
  if (error) throw new Error(error.message);
}
