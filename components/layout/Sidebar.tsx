"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { ViewerProfile } from "@/utils/profile";
import { ActionButton } from "@/components/ui/ActionButton";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { NavItem } from "@/components/ui/NavItem";
import { useNewPost } from "@/components/feed/NewPostContext";

export type NavActiveItem = "feed" | "summary" | "kids" | "notices" | "account";

const NAV_ITEMS: Array<{
  id: NavActiveItem;
  icon: "home" | "kids" | "bell" | "user";
  label: string;
  href: string;
}> = [
  { id: "feed", icon: "home", label: "Feed", href: "/" },
  { id: "kids", icon: "kids", label: "Niños", href: "/kids" },
  { id: "notices", icon: "bell", label: "Avisos", href: "/avisos" },
  { id: "account", icon: "user", label: "Mi cuenta", href: "/mi-cuenta" },
];

const FAMILY_NAV_ITEMS: Array<{
  id: NavActiveItem;
  icon: "home" | "kids" | "bell" | "user" | "sun";
  label: string;
  href: string;
}> = [
  { id: "feed", icon: "home", label: "Feed", href: "/family" },
  { id: "summary", icon: "sun", label: "Resumen del día", href: "/family/daily-summary" },
  { id: "account", icon: "user", label: "Mi cuenta", href: "/family/account" },
];

export interface SidebarProps {
  onNavigate?: () => void;
  profile: ViewerProfile | null;
  variant?: "staff" | "family";
}

export function Sidebar({ onNavigate, profile, variant = "staff" }: SidebarProps) {
  const isFamily = variant === "family";
  const navItems = isFamily ? FAMILY_NAV_ITEMS : NAV_ITEMS;
  const { openModal } = useNewPost();
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);

  const activeItem: NavActiveItem = pathname.startsWith("/family/daily-summary")
    ? "summary"
    : pathname.startsWith("/family/account")
      ? "account"
      : pathname.startsWith("/kids") || pathname.startsWith("/family/kids")
        ? "kids"
        : pathname.startsWith("/avisos")
          ? "notices"
          : pathname.startsWith("/mi-cuenta")
            ? "account"
            : "feed";

  const name = profile?.name ?? "Cargando…";
  const initial = profile?.initial ?? "C";
  const meta =
    [
      profile?.role
        ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1)
        : null,
      profile?.daycareName ?? null,
    ]
      .filter(Boolean)
      .join(" · ") || "\u00A0";

  return (
    <aside className="sticky top-0 flex h-screen w-[248px] flex-none flex-col border-r border-[#ECE0D0] bg-[#FFFDF9] px-4 py-6">
      <Logo />
      {isFamily ? (
        <div className="mb-[18px]" />
      ) : (
        <ActionButton
          onClick={() => {
            openModal();
            onNavigate?.();
          }}
          className="mb-[18px] w-full py-3"
        >
          <Icon name="plus" size={17} strokeWidth={2.4} />
          Nueva publicación
        </ActionButton>
      )}
      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => (
          <NavItem
            key={item.href}
            icon={item.icon}
            label={item.label}
            href={item.href}
            active={item.id === activeItem}
          />
        ))}
      </nav>
      <div className="mt-[10px] border-t border-[#ECE0D0] pt-[14px]">
        <div className="flex items-center gap-[11px] px-2 py-[6px]">
          <Avatar initials={initial} bg="#F2937A" text="#FFFFFF" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-extrabold text-[#3F362E]">{name}</div>
            <div className="text-xs text-[#A89A8B]">{meta}</div>
          </div>
          <button
            type="button"
            title="Cerrar sesión"
            disabled={signingOut}
            onClick={async () => {
              setSigningOut(true);
              try {
                await createClient().auth.signOut();
                router.replace("/auth/login");
              } catch (error) {
                console.error("sign out", error);
              } finally {
                setSigningOut(false);
              }
            }}
            className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-[#F6ECDF] text-[#94887B] disabled:opacity-60"
          >
            <Icon name="logout" size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
