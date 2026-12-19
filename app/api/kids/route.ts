import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

interface CreateKidPayload {
  fullName: string;
  birthDate: string; // "dd/mm/aaaa" (validado por el modal; se convierte a ISO aquí)
  room: string; // nombre de la sala (el select envía el nombre)
  allergies: string; // separadas por coma, ej. "Maní, Lactosa"
  medicalNotes: string;
}

// Valida "dd/mm/aaaa" y la convierte a ISO "yyyy-mm-dd".
function toIsoBirthDate(value: string): string | undefined {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return undefined;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date > today) return undefined;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient(await cookies());

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  // Children data is staff-only: parents cannot create children.
  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!profile || profile.role === "parent") {
    return NextResponse.json({ error: "Sin permisos" }, { status: 403 });
  }

  let payload: CreateKidPayload;
  try {
    payload = (await request.json()) as CreateKidPayload;
  } catch {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const fullName = payload.fullName?.trim() ?? "";
  if (!fullName) {
    return NextResponse.json(
      { error: "El nombre es requerido" },
      { status: 400 },
    );
  }

  const birthDate = toIsoBirthDate(payload.birthDate ?? "");
  if (!birthDate) {
    return NextResponse.json(
      { error: "Fecha de nacimiento inválida" },
      { status: 400 },
    );
  }

  // Resuelve la sala por nombre (las salas llegan del seed / tabla rooms).
  const roomName = payload.room?.trim() ?? "";
  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id")
    .eq("name", roomName)
    .maybeSingle();

  if (roomError || !room) {
    return NextResponse.json({ error: "Sala inválida" }, { status: 400 });
  }

  // Etiquetas en inglés para la BD ("maní" → "peanut"); valores desconocidos
  // se persisten en minúscula tal cual.
  const ALLERGY_TRANSLATIONS: Record<string, string> = {
    maní: "peanut",
    mani: "peanut",
    lactosa: "lactose",
    gluten: "gluten",
    huevo: "egg",
  };
  const allergyTags = (payload.allergies ?? "")
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
    .map((tag) => ALLERGY_TRANSLATIONS[tag] ?? tag);

  const { data: child, error } = await supabase
    .from("children")
    .insert({
      room_id: room.id,
      full_name: fullName,
      birth_date: birthDate,
      medical_notes: payload.medicalNotes?.trim() || null,
      allergy_tags: allergyTags,
    })
    .select(
      "id, room_id, full_name, birth_date, enrolled_at, medical_notes, allergy_tags, photo_consent, status, created_at",
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ child }, { status: 201 });
}
