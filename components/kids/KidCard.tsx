import Link from "next/link";
import type { MockKid } from "@/data/mock-kids";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";

interface KidCardProps {
  kid: MockKid;
  hrefBase?: string;
}

export function KidCard({ kid, hrefBase = "/kids" }: KidCardProps) {
  return (
    <Link
      href={`${hrefBase}/${kid.id}`}
      className="flex min-w-0 items-center gap-[14px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] p-4 shadow-[0_4px_14px_-12px_rgba(120,90,60,.5)] transition-[border-color,transform] duration-150 hover:-translate-y-[2px] hover:border-[#F2A78E]"
    >
      <Avatar
        initials={kid.initials}
        bg={kid.avatarColor}
        text={kid.avatarTextColor}
        size={48}
        fontSize={19}
      />
      <div className="min-w-0 flex-1">
        <div className="font-(family-name:--font-fredoka) text-[16px] font-semibold text-[#3F362E]">
          {kid.fullName}
        </div>
        <div className="text-[13px] text-[#A89A8B]">
          {kid.ageLabel} · {kid.linkedParentsLabel}
        </div>
      </div>
      {kid.tag ? (
        <Badge
          bg={kid.tag.type === "allergy" ? "#FBD8CC" : "#F9D2DE"}
          text={kid.tag.type === "allergy" ? "#D9684A" : "#C56486"}
        >
          {kid.tag.label}
        </Badge>
      ) : null}
      <Badge bg="#EADFD0" text="#8A7B68" size="small">
        {kid.room}
      </Badge>
      <Icon name="chevron-right" size={18} className="text-[#CBB89F]" strokeWidth={2.2} />
    </Link>
  );
}
