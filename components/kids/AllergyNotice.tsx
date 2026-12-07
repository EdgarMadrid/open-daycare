import { Icon } from "@/components/ui/Icon";
import type { MockKid } from "@/data/mock-kids";

interface AllergyNoticeProps {
  kid: MockKid;
}

export function AllergyNotice({ kid }: AllergyNoticeProps) {
  if (!kid.allergiesNote) return null;
  return (
    <div className="flex gap-[14px] rounded-2xl bg-[#FBDAD6] px-[18px] py-4">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-[11px] bg-[#F4A8A0]">
        <Icon name="alert-triangle" size={22} className="text-white" strokeWidth={2.2} />
      </span>
      <div>
        <div className="mb-[2px] text-[15px] font-extrabold text-[#C5413A]">
          Alergias y notas
        </div>
        <div className="text-[14.5px] leading-[1.5] text-[#B25249]">
          {kid.allergiesNote}
        </div>
      </div>
    </div>
  );
}
