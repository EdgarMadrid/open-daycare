import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isStaffRole } from "@/utils/roles";
import { getViewerProfile } from "@/utils/profile";
import { createClient } from "@/utils/supabase/server";
import { fetchFamilyKids } from "@/data/family-kids";
import { fetchSummaryForChild } from "@/data/summary";
import { formatNapDuration } from "@/data/posts";

// Resumen del día (SPEC 13, mockup resumen-dia.dc.html): 3 cards con conteos
// reales desde posts etiquetados + ánimo/lo más lindo desde daily_summaries.
// Solo familia: sin sesión → login; staff → /kids.

const HIGHLIGHT_COLORS: Array<{ bg: string; fg: string }> = [
  { bg: "#CFEBD8", fg: "#3E9B6C" },
  { bg: "#C7E7F1", fg: "#2E89A6" },
  { bg: "#F7E7A6", fg: "#9A7B1E" },
  { bg: "#E7DCF6", fg: "#7B5FC0" },
];

function longDateAR(): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

export default function SummaryPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  return (
    <Suspense fallback={<SummarySkeleton />}>
      <SummaryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SummaryContent({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const { child: childId } = await searchParams;
  const profile = await getViewerProfile();
  if (!profile) redirect("/auth/login");
  if (isStaffRole(profile.role)) redirect("/kids");

  const supabase = createClient(await cookies());
  const kids = await fetchFamilyKids(supabase, profile.id);
  const selected = kids.find((kid) => kid.id === childId) ?? kids[0] ?? null;
  const summary = selected ? await fetchSummaryForChild(supabase, selected.id) : null;

  return (
    <div className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-[34px] sm:px-10">
      <div className="mb-[22px] flex flex-wrap gap-[10px]">
        {kids.map((kid) => {
          const active = selected?.id === kid.id;
          return (
            <Link
              key={kid.id}
              href={`/summary?child=${kid.id}`}
              className={`flex items-center gap-2 rounded-full border-[1.5px] py-[7px] pr-4 pl-2 text-[14px] font-extrabold ${
                active
                  ? "border-[#3F362E] bg-[#3F362E] text-white"
                  : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
              }`}
            >
              {kid.fullName.split(" ")[0]}
            </Link>
          );
        })}
      </div>

      {summary ? (
        <>
          <div className="mb-[24px]">
            <div className="mb-[6px] text-[12.5px] font-extrabold tracking-[.8px] text-[#D9583C]">
              RESUMEN DEL DÍA
            </div>
            <h1 className="font-(family-name:--font-fredoka) text-[32px] font-semibold leading-tight text-[#3F362E]">
              El día de {summary.child.name.split(" ")[0]}
            </h1>
            <p className="m-0 mt-[6px] text-[15px] capitalize text-[#9A6A6A]">
              {longDateAR()}
            </p>
          </div>

          {/* 3 cards: comidas / siesta / momentos */}
          <div className="mb-[24px] grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-[18px] bg-[#F7E7A6] p-4 text-center sm:p-5">
              <UtensilsIcon />
              <div className="font-(family-name:--font-fredoka) text-[26px] font-semibold text-[#9A7B1E]">
                {summary.stats.meals}
              </div>
              <div className="text-[13px] font-semibold text-[#9A7B1E]">comidas</div>
            </div>
            <div className="rounded-[18px] bg-[#E7DCF6] p-4 text-center sm:p-5">
              <MoonIcon />
              <div className="font-(family-name:--font-fredoka) text-[26px] font-semibold text-[#7B5FC0]">
                {formatNapDuration(summary.stats.napMinutes) ?? "0"}
              </div>
              <div className="text-[13px] font-semibold text-[#7B5FC0]">de siesta</div>
            </div>
            <div className="rounded-[18px] bg-[#C7E7F1] p-4 text-center sm:p-5">
              <StarIcon />
              <div className="font-(family-name:--font-fredoka) text-[26px] font-semibold text-[#2E89A6]">
                {summary.stats.moments}
              </div>
              <div className="text-[13px] font-semibold text-[#2E89A6]">momentos</div>
            </div>
          </div>

          {/* Ánimo del día */}
          <div className="mb-[24px] flex items-center gap-[14px] rounded-[16px] border border-[#ECE0D0] bg-[#FFFDF9] px-[18px] py-4">
            <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#F9D2DE]">
              <MoodIcon />
            </div>
            <div>
              <div className="text-[13px] text-[#A89A8B]">Ánimo del día</div>
              <div className="font-(family-name:--font-fredoka) text-[18px] font-semibold text-[#3F362E]">
                {summary.summary?.mood || "Sin registro todavía"}
              </div>
            </div>
          </div>

          {/* LO MÁS LINDO DE HOY */}
          {(summary.summary?.highlights.length ?? 0) > 0 && (
            <>
              <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
                LO MÁS LINDO DE HOY
              </div>
              <div className="flex flex-col gap-[14px]">
                {summary.summary!.highlights.map((highlight, index) => {
                  const colors = HIGHLIGHT_COLORS[index % HIGHLIGHT_COLORS.length];
                  const content = (
                    <>
                      <div
                        className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full"
                        style={{ background: colors.bg }}
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ background: colors.fg }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div
                          className="font-(family-name:--font-fredoka) text-[16px] font-semibold"
                          style={{ color: colors.fg }}
                        >
                          {highlight.title}
                        </div>
                        <div className="mt-[2px] text-[14px] text-[#94887B]">
                          {highlight.time}
                          {highlight.note ? ` · ${highlight.note}` : ""}
                        </div>
                      </div>
                    </>
                  );
                  return highlight.postId ? (
                    <Link
                      key={`${highlight.title}-${index}`}
                      href={`/posts/${highlight.postId}`}
                      className="flex items-start gap-[14px]"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div
                      key={`${highlight.title}-${index}`}
                      className="flex items-start gap-[14px]"
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="rounded-[16px] border border-[#ECE0D0] bg-[#FFFDF9] px-[18px] py-6 text-[15px] text-[#94887B]">
          {kids.length === 0
            ? "Todavía no tenés niños vinculados a tu cuenta."
            : "Sin resumen disponible."}
        </div>
      )}
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-5 pt-[34px] sm:px-10">
      <div className="flex flex-col gap-4">
        <div className="h-24 animate-pulse rounded-2xl bg-[#ECE0D0]/60" />
        <div className="h-24 animate-pulse rounded-2xl bg-[#ECE0D0]/60" />
      </div>
    </div>
  );
}

// Íconos inline del mockup (utensillos, luna, estrella, carita): faltan en el
// set compartido de Icon, así que viven locales a esta pantalla.
function UtensilsIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#9A7B1E"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mb-2"
    >
      <path d="M3 11h18a8 8 0 0 1-16 0M12 3v3" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#7B5FC0"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mb-2"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#2E89A6"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mb-2"
    >
      <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 17l-5.2 2.1 1-5.8-4.3-4.1 5.9-.9z" />
    </svg>
  );
}

function MoodIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#C56486"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
    </svg>
  );
}
