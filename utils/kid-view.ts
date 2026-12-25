import { io } from "next/cache";
import { AVATAR_PALETTE, MONTHS_ES, type MockKid } from "@/data/mock-kids";

// Mapeo centralizado de filas de `children` (join rooms) al tipo MockKid que
// renderiza las pantallas de staff y de familia. Compartido por /kids y
// /family/kids para no duplicar la lógica de edad/avatario.
export async function childRowToMockKid(
  row: {
    id: string;
    full_name: string;
    birth_date: string;
    medical_notes: string | null;
    allergy_tags: string[];
    room_name: string;
  },
  index: number,
): Promise<MockKid> {
  // Age is request-time data under cacheComponents (prerender would
  // capture an unstable Date.now()).
  await io();
  const [year, month, day] = row.birth_date.split("-").map(Number);

  const birth = new Date(year, month - 1, day);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;

  const firstName = row.full_name.trim().split(/\s+/)[0];
  const [color, textColor] = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
  const firstAllergy = row.allergy_tags[0];

  return {
    id: row.id,
    firstName,
    fullName: row.full_name,
    initials: firstName.charAt(0).toUpperCase(),
    avatarColor: color,
    avatarTextColor: textColor,
    age,
    ageLabel: `${age} ${age === 1 ? "año" : "años"}`,
    room: row.room_name,
    linkedParentsLabel: "sin padres vinculados",
    tag: firstAllergy
      ? { type: "allergy", label: firstAllergy.toUpperCase() }
      : undefined,
    allergiesNote: row.medical_notes ?? undefined,
    birthDate: `${day} ${MONTHS_ES[month - 1]} ${year}`,
    admission: `${MONTHS_ES[today.getMonth()]} ${today.getFullYear()}`,
    parents: [],
  };
}
