import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export { isStaffRole } from "./roles";

export interface ViewerProfile {
  id: string;
  name: string;
  initial: string;
  role: string | null;
  daycareName: string | null;
}

// Perfil del usuario autenticado para el shell (sidebar). `cache` deduplica
// las llamadas dentro del mismo request (desktop sidebar + drawer móvil).
export const getViewerProfile = cache(
  async (): Promise<ViewerProfile | null> => {
    try {
      // Supabase SSR lee Date.now() al validar expiración de tokens: bajo
      // cacheComponents hay que marcar el IO para que el valor salga del
      // shell estático y se resuelva en cada request.
      await io();
      const supabase = await createClient(await cookies());
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;

      const { data: profile } = await supabase
        .from("users")
        .select("full_name, role, daycares(name)")
        .eq("id", auth.user.id)
        .maybeSingle();

      const name =
        profile?.full_name ?? auth.user.email?.split("@")[0] ?? "Usuario";
      // Embed many-to-one `daycares(name)`: PostgREST devuelve objeto (no
      // array); el tipado generado lo declara como array.
      const daycare = (profile?.daycares ?? null) as
        | { name?: string }
        | { name?: string }[]
        | null;
      return {
        id: auth.user.id,
        name,
        initial: name.charAt(0).toUpperCase(),
        role: profile?.role ?? null,
        daycareName: Array.isArray(daycare)
          ? daycare[0]?.name ?? null
          : daycare?.name ?? null,
      };
    } catch (error) {
      console.error("viewer profile", error);
      return null;
    }
  },
);
