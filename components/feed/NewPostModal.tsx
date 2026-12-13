"use client";

import { useEffect, useRef, useState } from "react";
import { useNewPost } from "@/components/feed/NewPostContext";
import { Icon } from "@/components/ui/Icon";
import { MOCK_KIDS } from "@/data/mock-kids";
import type { NewPostInput, PostType } from "@/data/mock-posts";

// Pills de TIPO: colores exactos del mockup crear-publicacion.dc.html.
const POST_TYPE_OPTIONS: Array<{
  type: PostType;
  label: string;
  activeBg: string;
  activeText: string;
  inactiveBg: string;
  inactiveText: string;
}> = [
  { type: "meal", label: "Comida", activeBg: "#9A7B1E", activeText: "#FFFFFF", inactiveBg: "#F7E7A6", inactiveText: "#9A7B1E" },
  { type: "nap", label: "Siesta", activeBg: "#7B5FC0", activeText: "#FFFFFF", inactiveBg: "#E7DCF6", inactiveText: "#7B5FC0" },
  { type: "activity", label: "Actividad", activeBg: "#2E89A6", activeText: "#FFFFFF", inactiveBg: "#C7E7F1", inactiveText: "#2E89A6" },
  { type: "achievement", label: "Logro", activeBg: "#3E9B6C", activeText: "#FFFFFF", inactiveBg: "#CFEBD8", inactiveText: "#3E9B6C" },
  { type: "mood", label: "Ánimo", activeBg: "#C56486", activeText: "#FFFFFF", inactiveBg: "#F9D2DE", inactiveText: "#C56486" },
  { type: "photo", label: "Foto", activeBg: "#D9684A", activeText: "#FFFFFF", inactiveBg: "#FBD8CC", inactiveText: "#D9684A" },
  { type: "announcement", label: "Anuncio", activeBg: "#4E72C8", activeText: "#FFFFFF", inactiveBg: "#CCD8F4", inactiveText: "#4E72C8" },
];

const MAX_PHOTOS = 4;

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

interface NewPostModalProps {
  onSubmit: (input: NewPostInput) => void;
}

export function NewPostModal({ onSubmit }: NewPostModalProps) {
  const { closeModal } = useNewPost();
  const [selectedKidIds, setSelectedKidIds] = useState<string[]>([]);
  const [wholeRoom, setWholeRoom] = useState(false);
  const [type, setType] = useState<PostType>("meal");
  const [text, setText] = useState("");
  const [photoCount, setPhotoCount] = useState(0);
  const [kidError, setKidError] = useState(false);
  const [textError, setTextError] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Cierre con Esc + foco atrapado dentro del modal.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKeyDown);
    cardRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closeModal]);

  function toggleKid(kidId: string) {
    setKidError(false);
    setWholeRoom(false);
    setSelectedKidIds((prev) =>
      prev.includes(kidId) ? prev.filter((id) => id !== kidId) : [...prev, kidId],
    );
  }

  function toggleWholeRoom() {
    setKidError(false);
    setWholeRoom((prev) => !prev);
    setSelectedKidIds([]);
  }

  function handleSubmit() {
    const invalidKids = selectedKidIds.length === 0 && !wholeRoom;
    const invalidText = text.trim() === "";
    setKidError(invalidKids);
    setTextError(invalidText);
    if (invalidKids || invalidText) return;

    onSubmit({ kidIds: selectedKidIds, wholeRoom, type, text, photoCount });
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
            className="text-[15px] font-extrabold text-[#D9583C]"
          >
            Publicar
          </button>
        </div>

        <div className="px-[26px] py-6">
          <SectionLabel>PARA</SectionLabel>
          <div
            className={`mb-[22px] flex flex-wrap gap-[9px] ${kidError ? "rounded-[14px] ring-2 ring-red-400" : ""}`}
          >
            {MOCK_KIDS.map((kid) => {
              const active = selectedKidIds.includes(kid.id);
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
                  <span
                    className="flex h-[26px] w-[26px] items-center justify-center rounded-full font-(family-name:--font-fredoka) text-[13px] font-semibold"
                    style={{ background: kid.avatarColor, color: kid.avatarTextColor }}
                  >
                    {kid.initials}
                  </span>
                  {kid.firstName}
                </button>
              );
            })}
            <button
              type="button"
              onClick={toggleWholeRoom}
              className={`rounded-full border-[1.5px] px-4 py-[6px] text-sm font-bold ${
                wholeRoom
                  ? "border-[#3F362E] bg-[#3F362E] text-white"
                  : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
              }`}
            >
              Toda la sala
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
                  className="rounded-full px-4 py-2 text-[13.5px] font-extrabold"
                  style={{
                    background: active ? option.activeBg : option.inactiveBg,
                    color: active ? option.activeText : option.inactiveText,
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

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
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: photoCount }).map((_, index) => (
              <div
                key={index}
                className="flex h-24 w-24 items-center justify-center rounded-[14px] border border-[#ECE0D0] bg-[#F4ECE1] text-[#CBB89F]"
              >
                <Icon name="image" size={26} />
              </div>
            ))}
            {photoCount < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => setPhotoCount((count) => count + 1)}
                className="flex h-24 w-24 flex-col items-center justify-center gap-[6px] rounded-[14px] border-[1.5px] border-dashed border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290]"
              >
                <Icon name="plus" size={22} className="text-[#C5503A]" />
                <span className="text-xs">Agregar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
