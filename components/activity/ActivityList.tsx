"use client";

// Lista de actividad de /avisos (SPEC 14). Los items no son links (decisión
// del spec: navegación diferida). "Cargar más" pagina vía GET /api/activity.
import { useState } from "react";
import {
  avatarColorsFor,
  formatRelativeTime,
  initialsFromName,
} from "@/data/posts";
import type { ActivityEventVM, ActivityEventType } from "@/data/activity";

interface ActivityListProps {
  initialEvents: ActivityEventVM[];
  initialHasMore: boolean;
}

function eventText(event: ActivityEventVM): React.ReactNode {
  const actor = <b>{event.actorName}</b>;
  switch (event.type) {
    case "comment":
      return event.postAuthorName && event.postAuthorName !== event.actorName ? (
        <>
          {actor} comentó en la publicación de {event.postAuthorName}.
        </>
      ) : (
        <>{actor} comentó en su propia publicación.</>
      );
    case "reaction":
      return (
        <>
          {actor} reaccionó a la publicación de {event.postAuthorName ?? "…"}.
        </>
      );
    case "post":
      return <>{actor} publicó una nueva publicación.</>;
    case "activation":
      return (
        <>
          {actor} activó su cuenta y ya sigue a {event.childName ?? "…"}.
        </>
      );
  }
}

// Círculo de 40px: avatar de iniciales (comment/post), ✅ verde (activation)
// y ❤️ rosa (reaction) — mismo estilo del mockup.
function EventAvatar({ type, actorName }: { type: ActivityEventType; actorName: string }) {
  const initials = initialsFromName(actorName);
  const { bg, text } = avatarColorsFor(actorName);
  const base =
    "flex h-10 w-10 flex-none items-center justify-center rounded-full text-[15px] font-semibold";
  if (type === "activation") {
    return (
      <span className={`${base} bg-[#CFEBD8] text-[#3E9B6C]`}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
    );
  }
  if (type === "reaction") {
    return (
      <span className={`${base} bg-[#FBD8CC] text-[#D9684A]`}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" />
        </svg>
      </span>
    );
  }
  return (
    <span className={`${base} text-white`} style={{ backgroundColor: bg, color: text }}>
      {initials}
    </span>
  );
}

export function ActivityList({ initialEvents, initialHasMore }: ActivityListProps) {
  const [events, setEvents] = useState(initialEvents);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);

  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const response = await fetch(`/api/activity?limit=20&offset=${events.length}`);
      const payload = (await response.json()) as {
        events?: ActivityEventVM[];
        hasMore?: boolean;
      };
      if (payload.events) {
        setEvents((prev) => [...prev, ...payload.events!]);
        setHasMore(payload.hasMore ?? false);
      }
    } catch {
      // Sin retry automático; el botón queda disponible.
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {events.length === 0 && (
        <div className="rounded-2xl border border-[#ECE0D0] bg-[#FFFDF9] px-[18px] py-6 text-center text-[14.5px] text-[#94887B]">
          Todavía no hay actividad
        </div>
      )}
      {events.map((event) => (
        <div
          key={event.id}
          className="flex items-start gap-[13px] rounded-2xl border border-[#ECE0D0] bg-[#FFFDF9] px-[18px] py-4"
        >
          <EventAvatar type={event.type} actorName={event.actorName} />
          <div className="min-w-0 flex-1">
            <div className="text-[14.5px] leading-snug text-[#4A4038]">
              {eventText(event)}
              {event.type === "post" && event.postType && (
                <span className="ml-2 inline-block rounded-full bg-[#FBE3D8] px-2 py-[2px] align-middle text-[11px] font-bold uppercase tracking-wide text-[#D9583C]">
                  {event.postType}
                </span>
              )}
            </div>
            <div
              className="mt-[3px] text-[12.5px] text-[#A89A8B]"
              suppressHydrationWarning
            >
              {formatRelativeTime(event.createdAt, new Date())}
            </div>
          </div>
        </div>
      ))}
      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className="mx-auto flex items-center gap-2 rounded-full border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-6 py-[10px] text-[14px] font-extrabold text-[#6E6359] disabled:opacity-60"
        >
          {loadingMore && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#6E6359] border-t-transparent" />
          )}
          Cargar más
        </button>
      )}
    </div>
  );
}
