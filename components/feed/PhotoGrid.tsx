"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import type { PostPhotoVM } from "@/data/posts";

const AUTOPLAY_MS = 15_000;
const SWIPE_THRESHOLD = 80;

// Estado compartido de carrusel: drag (pointer), swipe por umbral y
// auto-avance cada 15s (se reinicia al navegar y se pausa durante el drag).
// El índice puede ser controlado (viewer con index del padre) o interno.
function useCarousel(
  length: number,
  onNavigate: (index: number) => void,
  controlledIndex?: number,
) {
  const [internalIndex, setInternalIndex] = useState(0);
  const index = controlledIndex ?? internalIndex;
  const [dragX, setDragX] = useState<number | null>(null);
  const dragStart = useRef<number | null>(null);

  const navigate = useCallback(
    (target: number) => {
      const wrapped = ((target % length) + length) % length;
      if (controlledIndex === undefined) setInternalIndex(wrapped);
      onNavigate(wrapped);
    },
    [length, onNavigate, controlledIndex],
  );
  const next = useCallback(() => navigate(index + 1), [index, navigate]);
  const prev = useCallback(() => navigate(index - 1), [index, navigate]);

  useEffect(() => {
    if (length < 2 || dragX !== null) return;
    const timer = setTimeout(next, AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, length, next, dragX]);

  function onPointerDown(event: React.PointerEvent) {
    dragStart.current = event.clientX;
    setDragX(0);
  }

  function onPointerMove(event: React.PointerEvent) {
    if (dragStart.current === null) return;
    setDragX(event.clientX - dragStart.current);
  }

  function onPointerUp() {
    if (dragStart.current === null) return;
    const dx = dragX ?? 0;
    dragStart.current = null;
    setDragX(null);
    if (Math.abs(dx) > SWIPE_THRESHOLD) {
      if (dx < 0) next();
      else prev();
    }
  }

  const trackStyle =
    dragX === null
      ? { transform: `translateX(${-index * 100}%)`, transition: "transform .35s ease" }
      : { transform: `translateX(calc(${-index * 100}% + ${dragX}px))`, transition: "none" };

  return { index, navigate, next, prev, dragX, trackStyle, onPointerDown, onPointerMove, onPointerUp };
}

interface CarouselTrackProps {
  photos: PostPhotoVM[];
  index: number;
  trackStyle: React.CSSProperties;
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerMove: (event: React.PointerEvent) => void;
  onPointerUp: () => void;
  onPhotoClick?: (index: number) => void;
}

// Pista de slides compartida por el carrusel inline y el viewer fullscreen.
function CarouselTrack({
  photos,
  index,
  trackStyle,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPhotoClick,
}: CarouselTrackProps) {
  return (
    <div
      className="flex h-full w-full cursor-grab touch-pan-y select-none items-center active:cursor-grabbing"
      style={trackStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {photos.map((photo, slide) => (
        <div
          key={photo.id}
          className="relative flex h-full w-full flex-none items-center justify-center"
          onClick={(event) => {
            event.stopPropagation();
            onPhotoClick?.(slide);
          }}
        >
          <Image
            src={photo.url}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 640px"
            draggable={false}
            loading="lazy"
            className="rounded-[16px] object-cover"
          />
        </div>
      ))}
      <span className="sr-only">{index + 1}</span>
    </div>
  );
}

interface CarouselDotsProps {
  count: number;
  index: number;
  onNavigate: (index: number) => void;
  light?: boolean;
}

// Dots clickeables para saltar directo a una foto.
function CarouselDots({ count, index, onNavigate, light }: CarouselDotsProps) {
  return (
    <div className="flex gap-[6px]">
      {Array.from({ length: count }).map((_, dot) => (
        <button
          key={dot}
          type="button"
          aria-label={`Ir a foto ${dot + 1}`}
          onClick={(event) => {
            event.stopPropagation();
            onNavigate(dot);
          }}
          className="h-[8px] w-[8px] rounded-full"
          style={{
            background:
              dot === index
                ? light
                  ? "#FFFFFF"
                  : "#D9684A"
                : light
                  ? "rgba(255,255,255,.4)"
                  : "rgba(217,104,74,.3)",
          }}
        />
      ))}
    </div>
  );
}

interface PhotoGridProps {
  photos: PostPhotoVM[];
  postBody: string;
  // false en el feed (SPEC 17): las fotos no abren el viewer — el click
  // navega al detalle (la tarjeta es un Link y el viewer vive ahí).
  expand?: boolean;
}

// ≤3 fotos: grid del mockup (1 grande; 2 dos columnas; 3 grande + 2 apiladas).
// >3 fotos: carrusel inline (wipe, drag con mouse, dots y auto-avance 15s);
// click en la foto abre el viewer fullscreen. Click abre el viewer con
// prev/next y teclado en ambos casos.
export function PhotoGrid({ photos, postBody, expand = true }: PhotoGridProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (photos.length === 0) return null;

  if (photos.length > 3) {
    return (
      <>
        <div className="mb-1">
          <InlineCarousel photos={photos} onOpenViewer={expand ? setOpenIndex : undefined} />
        </div>
        {openIndex !== null && (
          <PhotoViewer
            photos={photos}
            index={openIndex}
            alt={postBody}
            onClose={() => setOpenIndex(null)}
            onNavigate={setOpenIndex}
          />
        )}
      </>
    );
  }

  const gridClass = "grid grid-cols-2";

  return (
    <>
      <div className={`mb-1 gap-[6px] ${gridClass}`}>
        {photos.length === 3 ? (
          <button
            type="button"
            onClick={expand ? () => setOpenIndex(0) : undefined}
            className="relative row-span-2 h-[260px] overflow-hidden rounded-[16px]"
          >
            <Image src={photos[0].url} alt="" fill sizes="(max-width: 768px) 100vw, 640px" className="object-cover" />
          </button>
        ) : null}
        {photos
          .slice(photos.length === 3 ? 1 : 0)
          .map((photo, index) => {
            const realIndex = photos.length === 3 ? index + 1 : index;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={expand ? () => setOpenIndex(realIndex) : undefined}
                className={
                  photos.length === 1
                    ? "relative h-[300px] overflow-hidden rounded-[16px]"
                    : "relative h-[148px] overflow-hidden rounded-[16px]"
                }
              >
                <Image
                  src={photo.url}
                  alt=""
                  fill
                  sizes={photos.length === 1 ? "(max-width: 768px) 100vw, 640px" : "(max-width: 768px) 50vw, 320px"}
                  className="object-cover"
                  loading="lazy"
                />
              </button>
            );
          })}
      </div>
      {openIndex !== null && (
        <PhotoViewer
          photos={photos}
          index={openIndex}
          alt={postBody}
          onClose={() => setOpenIndex(null)}
          onNavigate={setOpenIndex}
        />
      )}
    </>
  );
}

interface InlineCarouselProps {
  photos: PostPhotoVM[];
  onOpenViewer?: (index: number) => void;
}

// Carrusel embebido en el post (más de 3 fotos): cambia de foto en foto sin
// expandir; click en la foto abre el viewer fullscreen.
function InlineCarousel({ photos, onOpenViewer }: { photos: PostPhotoVM[]; onOpenViewer?: (index: number) => void }) {
  // Índice interno (no controlado); onNavigate es noop.
  const { index, navigate, trackStyle, onPointerDown, onPointerMove, onPointerUp } =
    useCarousel(photos.length, () => {});

  return (
    <div className="relative h-[300px] overflow-hidden rounded-[16px]">
      <CarouselTrack
        photos={photos}
        index={index}
        trackStyle={trackStyle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPhotoClick={onOpenViewer}
      />
      {photos.length > 1 && (
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => navigate(index - 1)}
          className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-1 text-white"
        >
          <Icon name="chevron-left" size={20} />
        </button>
      )}
      {photos.length > 1 && (
        <button
          type="button"
          aria-label="Siguiente"
          onClick={() => navigate(index + 1)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-1 text-white"
        >
          <Icon name="chevron-right" size={20} />
        </button>
      )}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
        <CarouselDots count={photos.length} index={index} onNavigate={navigate} />
      </div>
    </div>
  );
}

interface PhotoViewerProps {
  photos: PostPhotoVM[];
  index: number;
  alt: string;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

// Viewer fullscreen tipo carrusel: track deslizable (wipe), drag con mouse,
// flechas ←/→, click fuera cierra y auto-avance cada 15s (reinicia al navegar).
// El índice visible lo controla el padre (PhotoGrid); el hook va controlado.
export function PhotoViewer({ photos, index, alt, onClose, onNavigate }: PhotoViewerProps) {
  const { index: current, next, prev, trackStyle, onPointerDown, onPointerMove, onPointerUp } =
    useCarousel(photos.length, onNavigate, index);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") prev();
      if (event.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, prev, next]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-black/90 p-6"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute right-5 top-5 z-10 text-white/80 hover:text-white"
        onClick={onClose}
      >
        <Icon name="x" size={26} />
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Anterior"
            className="absolute left-4 z-10 text-white/80 hover:text-white"
            onClick={(event) => {
              event.stopPropagation();
              prev();
            }}
          >
            <Icon name="chevron-left" size={34} />
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            className="absolute right-4 z-10 text-white/80 hover:text-white"
            onClick={(event) => {
              event.stopPropagation();
              next();
            }}
          >
            <Icon name="chevron-right" size={34} />
          </button>
        </>
      )}
      <div
        className="flex h-full w-full cursor-grab touch-pan-y select-none items-center active:cursor-grabbing"
        style={trackStyle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onClick={(event) => event.stopPropagation()}
      >
        {photos.map((photo, slide) => (
          <div key={photo.id} className="relative flex h-full w-full flex-none items-center justify-center">
            <Image
              src={photo.url}
              alt={slide === current ? alt : ""}
              fill
              sizes="100vw"
              draggable={false}
              className="rounded-lg object-contain"
            />
          </div>
        ))}
      </div>
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
        <CarouselDots count={photos.length} index={current} onNavigate={onNavigate} light />
      </div>
    </div>
  );
}
