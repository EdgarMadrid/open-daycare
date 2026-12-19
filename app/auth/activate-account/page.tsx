import { Suspense } from "react";
import { AuthActivateScreen } from "@/components/auth/AuthActivateScreen";
import { createAdminClient } from "@/utils/supabase/admin";
import { io } from "next/cache";
import type { InviteData } from "@/components/auth/AuthActivateScreen";

export default async function ActivateAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ActivateContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ActivateContent({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  // Suspend prerender before DB/auth reads (auth-js reads Date.now()
  // internally, which the prerender detector flags).
  await io();
  const { code } = await searchParams;
  const trimmedCode = code?.trim().toUpperCase() ?? "";

  if (!trimmedCode) {
    return <AuthActivateScreen invalidCode="missing" />;
  }

  const admin = createAdminClient();

  // Lazy expiry (DB time), then read fresh status — same pattern as the
  // activate API so the page never trusts a stale row.
  await admin.rpc("expire_stale_invitations");

  const { data: invitation } = await admin
    .from("invitations")
    .select(
      "id, full_name, email, status, expires_at, child:children(full_name, room:rooms(name))",
    )
    .eq("code", trimmedCode)
    .single();

  if (!invitation) {
    return <AuthActivateScreen invalidCode="invalid" />;
  }
  if (invitation.status === "expired") {
    return <AuthActivateScreen invalidCode="expired" />;
  }
  if (invitation.status === "accepted") {
    return <AuthActivateScreen invalidCode="used" />;
  }
  if (invitation.status === "cancelled") {
    return <AuthActivateScreen invalidCode="cancelled" />;
  }

  const child = Array.isArray(invitation.child)
    ? invitation.child[0]
    : invitation.child;
  const roomRaw = child?.room as { name: string } | { name: string }[] | null;
  const childName = child?.full_name ?? "";
  const childRoom = Array.isArray(roomRaw)
    ? (roomRaw[0]?.name ?? "")
    : (roomRaw?.name ?? "");
  const invite: InviteData = {
    fullName: invitation.full_name,
    email: invitation.email,
    childName,
    childRoom,
    childInitial: childName.charAt(0).toUpperCase(),
  };

  return <AuthActivateScreen initialCode={trimmedCode} invite={invite} />;
}
