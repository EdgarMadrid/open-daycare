"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar, type NavActiveItem } from "./Sidebar";
import { SidebarDrawer } from "./SidebarDrawer";
import { Topbar } from "./Topbar";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const activeItem: NavActiveItem = pathname.startsWith("/kids")
    ? "kids"
    : pathname.startsWith("/avisos")
      ? "notices"
      : pathname.startsWith("/mi-cuenta")
        ? "account"
        : "feed";

  return (
    <div className="flex min-h-screen bg-[#F6ECDF]">
      <div className="hidden md:block">
        <Sidebar active={activeItem} />
      </div>
      <Topbar onMenuClick={() => setSidebarOpen(true)} />
      <SidebarDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        active={activeItem}
      />
      <main className="min-w-0 flex-1 pt-16 md:h-screen md:overflow-y-auto md:pt-0">
        <div className="mx-auto w-full max-w-[1440px]">{children}</div>
      </main>
    </div>
  );
}
