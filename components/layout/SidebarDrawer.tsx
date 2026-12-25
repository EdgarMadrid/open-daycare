"use client";

import { useDrawer } from "./DrawerContext";
import { Sidebar } from "./Sidebar";
import type { ViewerProfile } from "@/utils/profile";

interface SidebarDrawerProps {
  profile: ViewerProfile | null;
  variant?: "staff" | "family";
}

export function SidebarDrawer({ profile, variant = "staff" }: SidebarDrawerProps) {
  const { open, closeDrawer } = useDrawer();
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 md:hidden ${
          open ? "block" : "hidden"
        }`}
        onClick={closeDrawer}
      />
      <div
        className={`fixed inset-y-0 left-0 z-50 transition-transform duration-200 md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar onNavigate={closeDrawer} profile={profile} variant={variant} />
      </div>
    </>
  );
}
