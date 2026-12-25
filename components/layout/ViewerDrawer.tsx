import { getViewerProfile } from "@/utils/profile";
import { SidebarDrawer } from "./SidebarDrawer";

// Server component: mismo perfil del shell para el drawer móvil. Comparte
// cache con ViewerSidebar vía `cache()` en utils/profile.
export async function ViewerDrawer({ variant }: { variant?: "staff" | "family" }) {
  const profile = await getViewerProfile();
  return <SidebarDrawer profile={profile} variant={variant} />;
}
