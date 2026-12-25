"use client";

import { useState } from "react";
import { POST_TYPE_STYLES } from "@/components/ui/Chip";
import type { PostType } from "@/data/post-type";
import type { PostViewModel } from "@/data/posts";

// Verificar nombres exactos en data/post-type.ts antes de confiar en este import.
interface EditPostModalProps {
  post: PostViewModel;
  onClose: () => void;
  onSaved: (post: PostViewModel) => void;
}

const TYPE_OPTIONS: Array<{ type: PostType; label: string }> = [
  { type: "meal", label: "Comida" },
  { type: "nap", label: "Siesta" },
  { type: "activity", label: "Actividad" },
  { type: "achievement", label: "Logro" },
  { type: "mood", label: "Ánimo" },
  { type: "photo", label: "Foto" },
  { type: "announcement", label: "Anuncio" },
];

export function EditPostModal({ post, onClose, onSaved }: EditPostModalProps) {
  const [type, setType] = useState<PostType>(post.type);
  const [text, setText] = useState(post.body);
  const [textError, setTextError] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const invalidText = text.trim() === "";
    setTextError(invalidText);
    setApiError(null);
    if (invalidText || saving) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, body: text.trim() }),
      });
      const payload = (await response.json()) as { post?: PostViewModel; error?: string };
      if (!response.ok || !payload.post) {
        setApiError(payload.error ?? "No se pudo editar");
        return;
      }
      onSaved(payload.post);
      onClose();
    } catch {
      setApiError("No se pudo conectar con el servidor");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-6 py-10"
      onClick={(event) => {
        // El modal vive dentro del <Link> del PostCard (SPEC 17): sin
        // preventDefault el click dispara la navegación nativa y aborta
        // el PATCH de guardado.
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <div
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        className="w-full max-w-[580px] overflow-hidden rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,.35)] outline-none"
      >
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onClose();
            }}
            className="text-[15px] font-bold text-[#94887B]"
          >
            Cancelar
          </button>
          <span className="font-(family-name:--font-fredoka) text-lg font-semibold text-[#3F362E]">
            Editar publicación
          </span>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              handleSave();
            }}
            disabled={saving}
            className="flex items-center gap-2 text-[15px] font-extrabold text-[#D9583C] disabled:opacity-60"
          >
            {saving && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D9583C] border-t-transparent" />
            )}
            Guardar
          </button>
        </div>

        <div className="px-[26px] py-6">
          <div className="mb-[10px] text-xs font-extrabold tracking-[.7px] text-[#94887B]">TIPO</div>
          <div className="mb-[22px] flex flex-wrap gap-[9px]">
            {TYPE_OPTIONS.map((option) => {
              const active = type === option.type;
              const styles = POST_TYPE_STYLES[option.type];
              return (
                <button
                  key={option.type}
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setType(option.type);
                  }}
                  className={`rounded-full border-[1.5px] px-4 py-2 text-[13.5px] font-extrabold ${
                    active ? "border-[#3F362E]" : "border-transparent"
                  }`}
                  style={{
                    background: active ? styles.dot : styles.bg,
                    color: active ? "#FFFFFF" : styles.text,
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="mb-[10px] text-xs font-extrabold tracking-[.7px] text-[#94887B]">
            DESCRIPCIÓN
          </div>
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setTextError(false);
            }}
            className={`mb-[22px] block min-h-[120px] w-full resize-y rounded-[14px] border-[1.5px] bg-white px-4 py-[14px] text-[15px] leading-[1.5] text-[#3F362E] outline-none placeholder:text-[#B6A99B] ${
              textError ? "border-red-400" : "border-[#EADFD0]"
            }`}
          />
          {textError && (
            <p className="-mt-[14px] mb-[14px] text-[13px] font-bold text-red-500">
              La descripción es requerido
            </p>
          )}

          {apiError && (
            <p className="rounded-[14px] border border-red-300 bg-red-50 px-4 py-3 text-[13.5px] font-bold text-red-600">
              {apiError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
