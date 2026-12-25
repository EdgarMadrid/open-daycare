import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import type { MockKid } from "@/data/mock-kids";

interface KidProfileHeaderProps {
  kid: MockKid;
  hideEdit?: boolean;
}

export function KidProfileHeader({ kid, hideEdit }: KidProfileHeaderProps) {
  return (
    <div className="flex items-center gap-[18px]">
      <Avatar
        initials={kid.initials}
        bg={kid.avatarColor}
        text={kid.avatarTextColor}
        size={84}
        fontSize={34}
      />
      <div className="min-w-0 flex-1">
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[28px] font-semibold text-[#3F362E] [overflow-wrap:anywhere]">
          {kid.fullName}
        </h1>
        <p className="m-0 mt-[3px] text-[15px] text-[#94887B]">
          {kid.ageLabel} · Sala {kid.room}
        </p>
      </div>
      {!hideEdit && (
        <Link
          href="/agregar-nino"
          className="flex-none rounded-xl border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-4 py-[9px] text-[14px] font-bold text-[#6E6359]"
        >
          Editar
        </Link>
      )}
    </div>
  );
}

export function KidBackLink({ href = "/kids" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="mb-5 flex items-center gap-[7px] text-[14px] font-bold text-[#94887B]"
    >
      <Icon name="chevron-left" size={18} strokeWidth={2.2} />
      Volver a Niños
    </Link>  );
}
