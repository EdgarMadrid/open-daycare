"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useNewPost } from "@/components/feed/NewPostContext";
import { Icon } from "@/components/ui/Icon";
import { createClient } from "@/utils/supabase/client";
import type { PostType } from "@/data/post-type";

// Pills de TIPO: colores base exactos del mockup crear-publicacion.dc.html;
// estado activo = variante sólida (bg = dot, texto blanco) + borde #3F362E.
const POST_TYPE_OPTIONS: Array<{
  type: PostType;
  label: string;
  baseBg: string;
  baseText: string;
  activeBg: string;
}> = [
  { type: "meal", label: "Comida", baseBg: "#F7E7A6", baseText: "#9A7B1E", activeBg: "#9A7B1E" },
  { type: "nap", label: "Siesta", baseBg: "#E7DCF6", baseText: "#7B5FC0", activeBg: "#7B5FC0" },
  { type: "activity", label: "Actividad", baseBg: "#2E89A6", baseText: "#FFFFFF", activeBg: "#2E89A6" },
  { type: "achievement", label: "Logro", baseBg: "#CFEBD8", baseText: "#3E9B6C", activeBg: "#3E9B6C" },
  { type: "mood", label: "Ánimo", baseBg: "#F9D2DE", baseText: "#C56486", activeBg: "#C56486" },
  { type: "photo", label: "Foto", baseBg: "#FBD8CC", baseText: "#D9684A", activeBg: "#D9684A" },
  { type: "announcement", label: "Anuncio", baseBg: "#CCD8F4", baseText: "#4E72C8", activeBg: "#4E72C8" },
];

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

interface KidOption {
  id: string;
  fullName: string;
  roomName: string | null;
}

interface RoomOption {
  id: string;
  name: string;
}

import type { PostViewModel } from "@/data/posts";

interface SectionLabelProps {
  children: string;
}

function SectionLabel({ children }: SectionLabelProps) {
  return (
    <div className="mb-[10px] text-xs font-extrabold tracking-[.7px] text-[#94887B]">
      {children}
    </div>
  );
}

export function NewPostModal() {
  const { closeModal } = useNewPost();
  const [kids, setKids] = useState<KidOption[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(true);
  const [selectedKidIds, setSelectedKidIds] = useState<string[]>([]);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [allRooms, setAllRooms] = useState(false);
  const [type, setType] = useState<PostType>("meal");
  const [durationHours, setDurationHours] = useState("");
  const [durationMins, setDurationMins] = useState("");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [kidError, setKidError] = useState(false);
  const [textError, setTextError] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Carga lazy de children/rooms al abrir el modal (datos reales).
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const supabase = createClient();
      const [{ data: kidsData }, { data: roomsData }] = await Promise.all([
        supabase
          .from("children")
          .select("id, full_name, rooms(name)")
          .order("created_at", { ascending: true }),
        supabase.from("rooms").select("id, name").order("created_at", { ascending: true }),
      ]);
      if (cancelled) return;
      setKids(
        (kidsData ?? []).map((kid) => ({
          id: kid.id,
          fullName: kid.full_name,
          roomName: ((kid.rooms as unknown as { name: string } | null)?.name) ?? null,
        })),
      );
      setRooms(roomsData ?? []);
      setLoadingPeople(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Cierre con Esc + foco atrapado dentro del modal.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKeyDown);
    cardRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closeModal]);

  // Revoca las object URLs al desmontar.
  useEffect(
    () => () => {
      setPreviews((urls) => {
        urls.forEach((url) => URL.revokeObjectURL(url));
        return [];
      });
    },
    [],
  );

  const toggleKid = useCallback((kidId: string) => {
    setKidError(false);
    setApiError(null);
    setAllRooms(false);
    setSelectedRoomIds([]);
    setSelectedKidIds((prev) =>
      prev.includes(kidId) ? prev.filter((id) => id !== kidId) : [...prev, kidId],
    );
  }, []);

  const toggleRoom = useCallback((roomId: string) => {
    setKidError(false);
    setApiError(null);
    setAllRooms(false);
    setSelectedKidIds([]);
    setSelectedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId],
    );
  }, []);

  const toggleAllRooms = useCallback(() => {
    setKidError(false);
    setApiError(null);
    setSelectedKidIds([]);
    setSelectedRoomIds([]);
    setAllRooms((prev) => !prev);
  }, []);

  const addFiles = useCallback(
    (chosen: FileList | null) => {
      setPhotoError(null);
      if (!chosen || chosen.length === 0) return;
      const accepted: File[] = [];
      for (const file of chosen) {
        if (files.length + accepted.length >= MAX_PHOTOS) {
          setPhotoError(`Máximo ${MAX_PHOTOS} fotos`);
          break;
        }
        const validType = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
        if (!validType) {
          setPhotoError("Las fotos deben ser jpg, png o webp");
          continue;
        }
        if (file.size > MAX_PHOTO_BYTES) {
          setPhotoError("Cada foto debe pesar hasta 5MB");
          continue;
        }
        accepted.push(file);
      }
      if (accepted.length === 0) return;
      setFiles((prev) => [...prev, ...accepted]);
      setPreviews((prev) => [...prev, ...accepted.map((file) => URL.createObjectURL(file))]);
    },
    [files.length],
  );

  const removeFile = useCallback((index: number) => {
    setPreviews((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const { publishRef } = useNewPost();

  async function handleSubmit() {
    const invalidKids = selectedKidIds.length === 0 && selectedRoomIds.length === 0 && !allRooms;
    const invalidText = text.trim() === "";
    setKidError(invalidKids);
    setTextError(invalidText);
    setApiError(null);
    if (invalidKids || invalidText || publishing) return;

    setPublishing(true);
    try {
      const formData = new FormData();
      formData.set("type", type);
      formData.set("body", text.trim());
      selectedKidIds.forEach((id) => formData.append("childIds", id));
      selectedRoomIds.forEach((id) => formData.append("roomIds", id));
      if (allRooms) formData.set("allRooms", "1");
      if (type === "nap") {
        const hours = Number(durationHours) || 0;
        const mins = Number(durationMins) || 0;
        if (hours > 0 || mins > 0) formData.set("durationMinutes", String(hours * 60 + mins));
      }
      files.forEach((file) => formData.append("photos", file));

      const response = await fetch("/api/posts", { method: "POST", body: formData });
      const payload = (await response.json()) as { post?: unknown; error?: string };
      if (!response.ok || !payload.post) {
        setApiError(payload.error ?? "No se pudo publicar");
        return;
      }
      publishRef.current?.(payload.post as PostViewModel);
      closeModal();
    } catch {
      setApiError("No se pudo conectar con el servidor");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-6 py-10"
      onClick={closeModal}
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[580px] overflow-hidden rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,.35)] outline-none"
      >
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button
            type="button"
            onClick={closeModal}
            className="text-[15px] font-bold text-[#94887B]"
          >
            Cancelar
          </button>
          <span className="font-(family-name:--font-fredoka) text-lg font-semibold text-[#3F362E]">
            Nueva publicación
          </span>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={publishing}
            className="flex items-center gap-2 text-[15px] font-extrabold text-[#D9583C] disabled:opacity-60"
          >
            {publishing && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D9583C] border-t-transparent" />
            )}
            Publicar
          </button>
        </div>

        <div className="px-[26px] py-6">
          <SectionLabel>PARA</SectionLabel>
          <div
            className={`mb-[22px] flex flex-wrap gap-[9px] ${kidError ? "rounded-[14px] ring-2 ring-red-400" : ""}`}
          >
            {loadingPeople ? (
              <span className="px-2 py-2 text-sm text-[#94887B]">Cargando niños…</span>
            ) : (
              kids.map((kid) => {
                const active = selectedKidIds.includes(kid.id);
                const initials = kid.fullName.trim().split(/\s+/)[0]?.charAt(0).toUpperCase() ?? "·";
                return (
                  <button
                    key={kid.id}
                    type="button"
                    onClick={() => toggleKid(kid.id)}
                    className={`flex items-center gap-2 rounded-full border-[1.5px] py-[6px] pl-[6px] pr-[14px] text-sm font-bold ${
                      active
                        ? "border-[#3F362E] bg-[#3F362E] text-white"
                        : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
                    }`}
                  >
                    <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full font-(family-name:--font-fredoka) text-[13px] font-semibold"
                      style={{ background: "#EFE6D8", color: "#6E6359" }}
                    >
                      {initials}
                    </span>
                    {kid.fullName.trim().split(/\s+/)[0]}
                  </button>
                );
              })
            )}
            {rooms.map((room) => {
              const active = selectedRoomIds.includes(room.id);
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => toggleRoom(room.id)}
                  className={`flex items-center gap-2 rounded-full border-[1.5px] px-4 py-[6px] text-sm font-bold ${
                    active
                      ? "border-[#3F362E] bg-[#3F362E] text-white"
                      : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
                  }`}
                >
                  <Icon name="megaphone" size={15} />
                  {room.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={toggleAllRooms}
              className={`flex items-center gap-2 rounded-full border-[1.5px] px-4 py-[6px] text-sm font-bold ${
                allRooms
                  ? "border-[#3F362E] bg-[#3F362E] text-white"
                  : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
              }`}
            >
              <Icon name="megaphone" size={15} />
              Todas las salas
            </button>
          </div>
          {kidError && (
            <p className="-mt-[14px] mb-[14px] text-[13px] font-bold text-red-500">
              Elegí al menos un destinatario
            </p>
          )}

          <SectionLabel>TIPO</SectionLabel>
          <div className="mb-[22px] flex flex-wrap gap-[9px]">
            {POST_TYPE_OPTIONS.map((option) => {
              const active = type === option.type;
              return (
                <button
                  key={option.type}
                  type="button"
                  onClick={() => setType(option.type)}
                  className={`rounded-full border-[1.5px] px-4 py-2 text-[13.5px] font-extrabold ${
                    active ? "border-[#3F362E]" : "border-transparent"
                  }`}
                  style={{
                    background: active ? option.activeBg : option.baseBg,
                    color: active ? "#FFFFFF" : option.baseText,
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {type === "nap" && (
            <>
              <SectionLabel>DURACIÓN DE LA SIESTA (OPCIONAL)</SectionLabel>
              <div className="mb-[22px] flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-bold text-[#6E6359]">
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={durationHours}
                    onChange={(event) =>
                      setDurationHours(event.target.value.replace(/\D/g, "").slice(0, 2))
                    }
                    placeholder="0"
                    className="w-[70px] rounded-[10px] border-[1.5px] border-[#EADFD0] bg-white px-3 py-2 text-center text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
                  />
                  horas
                </label>
                <label className="flex items-center gap-2 text-sm font-bold text-[#6E6359]">
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={durationMins}
                    onChange={(event) =>
                      setDurationMins(event.target.value.replace(/\D/g, "").slice(0, 2))
                    }
                    placeholder="0"
                    className="w-[70px] rounded-[10px] border-[1.5px] border-[#EADFD0] bg-white px-3 py-2 text-center text-[15px] text-[#3F362E] outline-none placeholder:text-[#B6A99B]"
                  />
                  minutos
                </label>
              </div>
            </>
          )}

          <SectionLabel>DESCRIPCIÓN</SectionLabel>
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setTextError(false);
            }}
            placeholder="Contá cómo le fue hoy…"
            className={`mb-[22px] block min-h-[120px] w-full resize-y rounded-[14px] border-[1.5px] bg-white px-4 py-[14px] text-[15px] leading-[1.5] text-[#3F362E] outline-none placeholder:text-[#B6A99B] ${
              textError ? "border-red-400" : "border-[#EADFD0]"
            }`}
          />
          {textError && (
            <p className="-mt-[14px] mb-[14px] text-[13px] font-bold text-red-500">
              La descripción es requerido
            </p>
          )}

          <SectionLabel>FOTOS</SectionLabel>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-3">
            {previews.map((preview, index) => (
              <div
                key={preview}
                className="relative h-24 w-24 overflow-hidden rounded-[14px] border border-[#ECE0D0]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt={`Foto ${index + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  aria-label="Quitar foto"
                  className="absolute right-1 top-1 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-black/60 text-white"
                >
                  <Icon name="x" size={12} />
                </button>
              </div>
            ))}
            {files.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => {
                const input = fileInputRef.current;
                if (!input) return;
                try {
                  input.showPicker();
                } catch {
                  input.click();
                }
              }}
                className="flex h-24 w-24 flex-col items-center justify-center gap-[6px] rounded-[14px] border-[1.5px] border-dashed border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290]"
              >
                <Icon name="plus" size={22} className="text-[#C5503A]" />
                <span className="text-xs">Agregar</span>
              </button>
            )}
          </div>
          {photoError && (
            <p className="mt-2 text-[13px] font-bold text-red-500">{photoError}</p>
          )}

          {apiError && (
            <p className="mt-4 rounded-[14px] border border-red-300 bg-red-50 px-4 py-3 text-[13.5px] font-bold text-red-600">
              {apiError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
