import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { Resend } from "resend";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { generateInvitationCode, invitationExpiryDate } from "@/utils/invitation-code";
import { renderInvitationEmail } from "@/utils/email/invitation-template";

const RESEND_FROM = "Open DayCare <onboarding@resend.dev>";

const RELATIONSHIP_MAP: Record<string, "father" | "mother" | "guardian"> = {
  "Mamá": "mother",
  "Papá": "father",
  "Tutor/a": "guardian",
};

interface InvitationRequest {
  childId: string;
  fullName: string;
  email: string;
  relationship: string;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient(await cookies());

  // Only authenticated staff can send invitations.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  let body: Partial<InvitationRequest>;
  try {
    body = (await request.json()) as Partial<InvitationRequest>;
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  const { childId, fullName, email, relationship } = body;

  if (!childId || typeof childId !== "string") {
    return NextResponse.json({ error: "El niño es requerido" }, { status: 400 });
  }
  const trimmedName = typeof fullName === "string" ? fullName.trim() : "";
  if (!trimmedName) {
    return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });
  }
  const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return NextResponse.json({ error: "Formato de email inválido" }, { status: 400 });
  }
  const mappedRelationship = RELATIONSHIP_MAP[relationship ?? ""];
  if (!mappedRelationship) {
    return NextResponse.json({ error: "Parentesco inválido" }, { status: 400 });
  }

  // The child must exist.
  const { data: child, error: childError } = await supabase
    .from("children")
    .select("id, full_name")
    .eq("id", childId)
    .single();
  if (childError || !child) {
    return NextResponse.json({ error: "El niño no existe" }, { status: 404 });
  }

  // Insert with a unique code; retry once on code collision (last barrier: unique constraint).
  const expiresAt = invitationExpiryDate();
  const insertPayload = {
    child_id: child.id,
    invited_by: user.id,
    full_name: trimmedName,
    email: trimmedEmail,
    relationship: mappedRelationship,
    status: "pending" as const,
    expires_at: expiresAt.toISOString(),
  };

  let invitationId: string;
  let code: string;
  try {
    code = generateInvitationCode();
    const inserted = await supabase
      .from("invitations")
      .insert({ ...insertPayload, code })
      .select("id")
      .single();
    if (inserted.error) throw inserted.error;
    invitationId = inserted.data.id;
  } catch {
    code = generateInvitationCode();
    const inserted = await supabase
      .from("invitations")
      .insert({ ...insertPayload, code })
      .select("id")
      .single();
    if (inserted.error) {
      return NextResponse.json(
        { error: "No se pudo registrar la invitación" },
        { status: 500 },
      );
    }
    invitationId = inserted.data.id;
  }

  // Send the email through Resend (API key lives server-side only).
  const resend = new Resend(process.env.RESEND_API_KEY);
  try {
    const { error: emailError } = await resend.emails.send({
      from: RESEND_FROM,
      to: trimmedEmail,
      subject: "Invitación a Open DayCare",
      html: renderInvitationEmail({
        parentName: trimmedName,
        childName: child.full_name,
        relationship: mappedRelationship,
        code,
        expiresAt: expiresAt.toISOString(),
      }),
    });
    if (emailError) throw emailError;
  } catch {
    // The invitation row is useless without the email: delete it with the
    // admin client (RLS has no DELETE policy for the session client).
    const admin = createAdminClient();
    await admin.from("invitations").delete().eq("id", invitationId);
    return NextResponse.json(
      { error: "No se pudo enviar el correo de invitación" },
      { status: 502 },
    );
  }

  return NextResponse.json({
    code,
    expiresAt: expiresAt.toISOString(),
    childName: child.full_name,
  });
}
