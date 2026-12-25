import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

// Layout del panel de familia (SPEC 13): mismo shell con nav filtrada.
// Las rutas de familia viven bajo este segmento; el proxy garantiza que solo
// parents lleguen aquí.
export default function FamilyLayout({ children }: { children: ReactNode }) {
  return <AppShell variant="family">{children}</AppShell>;
}
