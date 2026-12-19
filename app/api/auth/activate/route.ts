import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";

interface ActivatePayload {
  code: string;
  email: string;
  password: string;
}

export async function POST(request: NextRequest) {
  // Invitation lookups run without a user session (anonymous activation),
  // so they go through the admin client (service role, server-side only).
  const admin = createAdminClient();
  const supabase = await createClient(await cookies());

  let payload: ActivatePayload;
  try {
    payload = (await request.json()) as ActivatePayload;
  } catch {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const code = payload.code?.trim().toUpperCase() ?? "";
  const email = payload.email?.trim().toLowerCase() ?? "";
  const password = payload.password ?? "";

  if (!code) {
    return NextResponse.json({ error: "El código es requerido" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Formato de email inválido" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "La contraseña debe tener al menos 6 caracteres" },
      { status: 400 },
    );
  }

  // Look up the invitation by code.
  const { data: invitation, error: invitationError } = await admin
    .from("invitations")
    .select(
      "id, child_id, full_name, email, relationship, status, expires_at, child:children(room:rooms(daycare_id))",
    )
    .eq("code", code)
    .single();

  if (invitationError || !invitation) {
    return NextResponse.json({ error: "Código inválido" }, { status: 400 });
  }

  // Lazy expiry (DB time via expire_stale_invitations), then re-read the fresh status.
  await admin.rpc("expire_stale_invitations");
  const { data: fresh, error: freshError } = await admin
    .from("invitations")
    .select("id, status")
    .eq("code", code)
    .single();

  if (freshError || !fresh) {
    return NextResponse.json({ error: "Código inválido" }, { status: 400 });
  }
  if (fresh.status === "expired") {
    return NextResponse.json(
      { error: "El código ha expirado" },
      { status: 400 },
    );
  }
  if (fresh.status === "accepted") {
    return NextResponse.json(
      { error: "Este código ya fue utilizado" },
      { status: 400 },
    );
  }
  if (fresh.status === "cancelled") {
    return NextResponse.json(
      { error: "Esta invitación fue cancelada" },
      { status: 400 },
    );
  }

  if (invitation.email.toLowerCase() !== email) {
    return NextResponse.json(
      { error: "El email no coincide con la invitación" },
      { status: 400 },
    );
  }

  const childRaw = Array.isArray(invitation.child)
    ? invitation.child[0]
    : invitation.child;
  const roomRaw = childRaw?.room as
    | { daycare_id: string }
    | { daycare_id: string }[]
    | null;
  const room = Array.isArray(roomRaw) ? roomRaw[0] : roomRaw;
  const daycareId = room?.daycare_id ?? "";

  // Create the auth user (role parent + full_name + daycare_id via
  // raw_user_meta_data; the handle_new_user trigger builds the profile row).
  const { data: signUp, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: "parent",
        full_name: invitation.full_name,
        daycare_id: daycareId,
      },
    },
  });

  if (signUpError || !signUp.user) {
    return NextResponse.json(
      { error: signUpError?.message ?? "No se pudo crear la cuenta" },
      { status: 400 },
    );
  }

  // Link the parent with the child using the invitation's relationship.
  const { error: linkError } = await supabase
    .from("parent_children")
    .upsert(
      {
        parent_id: signUp.user.id,
        child_id: invitation.child_id,
        relationship: invitation.relationship,
      },
      { onConflict: "parent_id,child_id", ignoreDuplicates: true },
    );
  if (linkError) {
    return NextResponse.json(
      { error: "Cuenta creada, pero no se pudo completar el vínculo" },
      { status: 500 },
    );
  }

  // Accept the invitation.
  const { error: acceptError } = await supabase
    .from("invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);
  if (acceptError) {
    return NextResponse.json(
      { error: "Cuenta creada, pero no se pudo cerrar la invitación" },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, childId: invitation.child_id });
}
