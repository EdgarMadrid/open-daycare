// View model de la pantalla "Avisos" (SPEC 14). Lee activity_events (log
// poblado por triggers de BD); paginación real en la tabla única.
import type { SupabaseClient } from "@supabase/supabase-js";

export type ActivityEventType = "comment" | "reaction" | "post" | "activation";

export interface ActivityEventVM {
  id: string;
  type: ActivityEventType;
  actorName: string;
  postAuthorName: string | null; // comment/reaction: autor del post comentado
  postType: string | null; // post: chip del tipo
  childName: string | null; // activation: niño seguido
  createdAt: string; // ISO
}

export interface ActivityPage {
  events: ActivityEventVM[];
  hasMore: boolean;
}

// Forma cruda de la fila de activity_events (payload jsonb con campos por tipo).
interface ActivityEventRow {
  id: string;
  type: string;
  actor_name: string;
  payload: {
    post_id?: string;
    post_author_name?: string;
    post_type?: string;
    child_name?: string;
  } | null;
  created_at: string;
}

function mapEventRow(row: ActivityEventRow): ActivityEventVM {
  const payload = row.payload ?? {};
  return {
    id: row.id,
    type: row.type as ActivityEventType,
    actorName: row.actor_name,
    postAuthorName: payload.post_author_name ?? null,
    postType: payload.post_type ?? null,
    childName: payload.child_name ?? null,
    createdAt: row.created_at,
  };
}

// Single query: RLS filtra por guardería del usuario logueado; el handler
// agrega el check de staff por defensa en profundidad.
export async function fetchActivity(
  client: SupabaseClient,
  limit: number,
  offset: number,
): Promise<ActivityPage> {
  const { data, error } = await client
    .from("activity_events")
    .select("id, type, actor_name, payload, created_at")
    .order("created_at", { ascending: false })
    // Tie-break: con created_at empatado (seed/backfill comparten timestamp)
    // limit/offset puede duplicar/omitir filas entre páginas sin un orden total.
    .order("id", { ascending: false })
    .range(offset, offset + limit);

  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as unknown as ActivityEventRow[]).map(mapEventRow);
  const hasMore = rows.length > limit;
  return { events: rows.slice(0, limit), hasMore };
}
