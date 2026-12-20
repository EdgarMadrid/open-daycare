import type { IconName } from "./Icon";
import Link from "next/link";
import { Icon } from "./Icon";

interface NavItemProps {
  icon: IconName;
  label: string;
  href: string;
  active?: boolean;
}

export function NavItem({ icon, label, href, active = false }: NavItemProps) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl px-3 py-[11px] text-[14.5px] ${
        active
          ? "bg-[#FBE3D8] font-extrabold text-[#D9583C]"
          : "bg-transparent font-semibold text-[#6E6359]"
      }`}
    >
      <Icon name={icon} size={19} />
      {label}
    </Link>
  );
}
