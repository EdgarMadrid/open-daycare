import { Suspense, type ReactNode } from "react";
import { ViewerSidebar } from "./ViewerSidebar";
import { Topbar } from "./Topbar";
import { ViewerDrawer } from "./ViewerDrawer";
import { DrawerProvider } from "./DrawerContext";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <DrawerProvider>
      <div className="flex min-h-screen bg-[#F6ECDF]">
        <div className="hidden md:block">
          <Suspense fallback={<SidebarFallback />}>
            <ViewerSidebar />
          </Suspense>
        </div>
        <Topbar />
        <Suspense fallback={null}>
          <ViewerDrawer />
        </Suspense>
        <main className="min-w-0 flex-1 pt-16 md:h-screen md:overflow-y-auto md:pt-0">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </DrawerProvider>
  );
}

// Placeholder mientras el perfil (dinámico) hace stream tras el límite de
// Suspense; el resto del shell prerenderiza como estático.
function SidebarFallback() {
  return (
    <div className="h-screen w-[248px] flex-none border-r border-[#ECE0D0] bg-[#FFFDF9]" />
  );
}
