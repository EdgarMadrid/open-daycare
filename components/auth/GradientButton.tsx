import Link from "next/link";
import type { ReactNode } from "react";

interface GradientButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}

export function GradientButton({
  children,
  href,
  onClick,
  type = "button",
  disabled,
  className,
}: GradientButtonProps) {
  const classes = `block w-full rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-center text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${className ?? ""}`;
  // Internal routes use next/link for prefetching + client-side navigation;
  // external URLs fall back to a plain anchor.
  if (href?.startsWith("/")) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {children}
    </button>
  );
}
