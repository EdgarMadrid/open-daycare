import Link from "next/link";
import { Icon } from "./Icon";

interface LogoProps {
  title?: string;
  subtitle?: string;
  href?: string;
}

export function Logo({ title = "OpenDayCare", subtitle = "Sala Soles", href = "/" }: LogoProps) {
  return (
    <Link href={href} className="flex items-center gap-[11px] px-2 pb-[22px] pt-1">
      <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl bg-[linear-gradient(155deg,#F8C3A8,#F2937A)]">
        <Icon name="sun" size={21} className="text-white" strokeWidth={2.2} />
      </span>
      <span>
        <span className="block font-(family-name:--font-fredoka) text-[17px] font-semibold leading-none text-[#3F362E]">
          {title}
        </span>
        <span className="mt-[2px] block text-[11.5px] text-[#A89A8B]">{subtitle}</span>
      </span>
    </Link>
  );
}
