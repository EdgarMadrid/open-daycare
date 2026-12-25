import { ViewerProfile, getViewerProfile } from "@/utils/profile";
import { Sidebar } from "./Sidebar";

// Server component: resuelve el perfil del usuario en el servidor y lo pasa
// como props al Sidebar client. Lee cookies, así que vive tras un límite de
// Suspense (AppShell lo envuelve).
export async function ViewerSidebar({ variant }: { variant?: "staff" | "family" }) {
  const profile = await getViewerProfile();
  return <Sidebar profile={profile} variant={variant} />;
}

export type { ViewerProfile };
