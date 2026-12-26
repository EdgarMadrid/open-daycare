"use client";

// SPEC 13 — Modal de staff para el resumen del día: ánimo + "Lo más lindo de
// hoy" (título req, nota, hora, post vinculado opcional del picker de hoy).
// GET /api/summaries precarga la fila de hoy; guardar hace upsert (POST).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import type { HighlightVM, SummaryForChild } from "@/data/summary";

interface DailySummaryModalProps {
  childId: string;
  childName: string;
  onClose: () => void;
}

interface HighlightDraft {
  title: string;
  note: string;
  time: string;
  postId: string;
}

function emptyHighlight(): HighlightDraft {
  const now = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  return { title: "", note: "", time: now, postId: "" };
}

export function DailySummaryModal({ childId, childName, onClose }: DailySummaryModalProps) {
  const router = useRouter();
  const [mood, setMood] = useState("");
  const [highlights, setHighlights] = useState<HighlightDraft[]>([]);
  const [todaysPosts, setTodaysPosts] = useState<SummaryForChild["todaysPosts"]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Precarga de la fila de hoy (si existe) + posts del niño para el picker.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(`/api/summaries?childId=${encodeURIComponent(childId)}`);
        const payload = (await response.json()) as SummaryForChild & { error?: string };
        if (cancelled) return;
        if (!response.ok) {
          setError(payload.error ?? "No se pudo cargar el resumen");
          setLoading(false);
          return;
        }
        setMood(payload.summary?.mood ?? "");
        setHighlights(
          (payload.summary?.highlights ?? []).map((item) => ({
            title: item.title,
            note: item.note ?? "",
            time: item.time,
            postId: item.postId ?? "",
          })),
        );
        setTodaysPosts(payload.todaysPosts ?? []);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError("No se pudo conectar con el servidor");
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [childId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const updateHighlight = (index: number, patch: Partial<HighlightDraft>) => {
    setHighlights((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const payloadHighlights = highlights
        .filter((item) => item.title.trim() !== "")
        .map((item): HighlightVM => ({
          title: item.title.trim(),
          note: item.note.trim() === "" ? null : item.note.trim(),
          time: item.time,
          postId: item.postId === "" ? null : item.postId,
        }));
      const response = await fetch("/api/summaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childId,
          mood: mood.trim() === "" ? null : mood.trim(),
          highlights: payloadHighlights,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "No se pudo guardar");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-6 py-10"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[580px] overflow-hidden rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,.35)] outline-none"
      >
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button type="button" onClick={onClose} className="text-[15px] font-bold text-[#94887B]">
            Cerrar
          </button>
          <span className="font-(family-name:--font-fredoka) text-lg font-semibold text-[#3F362E]">
            Resumen del día · {childName.split(" ")[0]}
          </span>
          <button
            type="button"
            onClick={save}
            disabled={loading || saving}
            className="flex items-center gap-2 text-[15px] font-extrabold text-[#D9583C] disabled:opacity-60"
          >
            {saving && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D9583C] border-t-transparent" />
            )}
            Guardar
          </button>
        </div>

        <div className="px-[26px] py-6">
          {loading ? (
            <p className="m-0 text-sm text-[#94887B]">Cargando…</p>
          ) : (
            <>
              <label className="mb-[10px] block text-xs font-extrabold tracking-[.7px] text-[#94887B]">
                ÁNIMO DEL DÍA (OPCIONAL)
              </label>
              <input
                type="text"
                value={mood}
                onChange={(event) => setMood(event.target.value)}
                placeholder="Contento y participativo"
                maxLength={140}
                className="mb-[24px] block w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[12px] text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
              />

              <div className="mb-[10px] flex items-center justify-between">
                <span className="text-xs font-extrabold tracking-[.7px] text-[#94887B]">
                  LO MÁS LINDO DE HOY
                </span>
                <button
                  type="button"
                  onClick={() => setHighlights((prev) => [...prev, emptyHighlight()])}
                  className="flex items-center gap-1 text-[13.5px] font-extrabold text-[#D9583C]"
                >
                  <Icon name="plus" size={14} strokeWidth={2.4} />
                  Agregar
                </button>
              </div>

              {highlights.length === 0 && (
                <p className="mb-[10px] text-[14px] text-[#A89A8B]">
                  Sin items todavía.
                </p>
              )}

              <div className="flex flex-col gap-[12px]">
                {highlights.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-[14px] border border-[#ECE0D0] bg-white p-[14px]"
                  >
                    <div className="mb-[8px] flex items-center gap-2">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(event) => updateHighlight(index, { title: event.target.value })}
                        placeholder="Título (requerido)"
                        maxLength={80}
                        className="min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#EADFD0] bg-[#FBF4EC] px-3 py-2 text-[14.5px] font-bold text-[#3F362E] outline-none placeholder:font-normal placeholder:text-[#B6A99B]"
                      />
                      <input
                        type="time"
                        value={item.time}
                        onChange={(event) => updateHighlight(index, { time: event.target.value })}
                        className="w-[110px] flex-none rounded-[10px] border-[1.5px] border-[#EADFD0] bg-[#FBF4EC] px-2 py-2 text-[13.5px] text-[#3F362E] outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Quitar item"
                        onClick={() =>
                          setHighlights((prev) => prev.filter((_, i) => i !== index))
                        }
                        className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#F6ECDF] text-[#94887B]"
                      >
                        <Icon name="x" size={14} />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={item.note}
                      onChange={(event) => updateHighlight(index, { note: event.target.value })}
                      placeholder="Nota corta (opcional)"
                      maxLength={280}
                      className="mb-[8px] block w-full rounded-[10px] border-[1.5px] border-[#EADFD0] bg-[#FBF4EC] px-3 py-2 text-[14px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
                    />
                    {todaysPosts.length > 0 && (
                      <label className="flex items-center gap-2 text-[13px] font-bold text-[#6E6359]">
                        Publicación vinculada:
                        <select
                          value={item.postId}
                          onChange={(event) => updateHighlight(index, { postId: event.target.value })}
                          className="min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#EADFD0] bg-[#FBF4EC] px-2 py-2 text-[13.5px] text-[#3F362E] outline-none"
                        >
                          <option value="">— sin link —</option>
                          {todaysPosts.map((post) => (
                            <option key={post.id} value={post.id}>
                              {post.time} · {post.type} · {post.body.slice(0, 40)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                ))}
              </div>

              {error && (
                <p className="mt-4 rounded-[14px] border border-red-300 bg-red-50 px-4 py-3 text-[13.5px] font-bold text-red-600">
                  {error}
                </p>
              )}
              {saved && !error && (
                <p className="mt-4 rounded-[14px] border border-[#B9DEC4] bg-[#EAF6EE] px-4 py-3 text-[13.5px] font-bold text-[#3E9B6C]">
                  Resumen guardado
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
