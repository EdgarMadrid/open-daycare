import type { MockKid } from "@/data/mock-kids";
import { KidCard } from "./KidCard";

interface KidListSectionProps {
  kids: MockKid[];
  label?: string;
  hrefBase?: string;
}

export function KidListSection({ kids, label = "SALA SOLES", hrefBase = "/kids" }: KidListSectionProps) {
  return (
    <section>
      <div className="mb-[14px] flex items-center gap-3">
        <span className="text-[12.5px] font-extrabold tracking-[.8px] text-[#3F362E]">
          {label}
        </span>
        <span className="text-[13px] text-[#A89A8B]">
          {kids.length} {kids.length === 1 ? "niño" : "niños"}
        </span>
        <span className="h-px flex-1 bg-[#E7DAC8]" />
      </div>
      <div className="grid gap-[14px] md:grid-cols-2">
        {kids.map((kid) => (
          <KidCard key={kid.id} kid={kid} hrefBase={hrefBase} />
        ))}
      </div>
    </section>
  );
}
