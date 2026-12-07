"use client";

import { Sidebar, type NavActiveItem } from "./Sidebar";

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  active?: NavActiveItem;
}

export function SidebarDrawer({ open, onClose, active }: SidebarDrawerProps) {
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 md:hidden ${
          open ? "block" : "hidden"
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed inset-y-0 left-0 z-50 transition-transform duration-200 md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar onNavigate={onClose} active={active} />
      </div>
    </>
  );
}
