import { AppShell } from "@/components/layout/AppShell";

// Shell de familia (SPEC 13): /summary es una ruta de familia (el staff es
// redirigido a /kids desde la página).
export default function SummaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell variant="family">{children}</AppShell>;
}
