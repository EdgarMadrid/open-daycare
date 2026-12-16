export type AllergyTag = "allergy" | "warning"; // MANÍ, LACTOSA | VINCULAR

export interface MockParent {
  id: string;
  name: string;
  relation: string; // "Mamá" | "Papá"
  initials: string;
  avatarColor: string;
  status: "active" | "pending";
  note: string;
}

// Datos del modal "Vincular padre" (SPEC 06): se mapean a MockParent.
export interface NewParentInput {
  name: string;
  email: string; // validado por el modal; no se guarda en MockParent (no existe campo)
  relation: "Mamá" | "Papá" | "Tutor/a";
  invitationCode: string; // 5 chars A-Z0-9, generado al abrir el modal
}

export interface MockKid {
  id: string; // slug de URL
  firstName: string;
  fullName: string;
  initials: string;
  avatarColor: string;
  avatarTextColor: string;
  age: number;
  ageLabel: string;
  room: string;
  linkedParentsLabel: string;
  tag?: { type: AllergyTag; label: string };
  allergiesNote?: string;
  birthDate: string;
  admission: string;
  parents: MockParent[];
}

// Salas: las salas reales viven en la tabla `rooms` (SPEC 10) y llegan por props
// desde el server. Ya no se usan salas hardcodeadas.
// Paleta de avatares: mismos colores ya usados en MOCK_KIDS, rotando.
export const AVATAR_PALETTE: Array<[string, string]> = [
  ["#A9D9E8", "#1F7A93"],
  ["#F4B8CC", "#C44A7A"],
  ["#B9DEC4", "#3E8B62"],
  ["#F4DC8E", "#9A7B1E"],
  ["#C9B6E8", "#7B5FC0"],
  ["#A9C7E8", "#1F7A93"],
];

export const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export interface NewKidInput {
  fullName: string;
  birthDate: string; // "dd/mm/aaaa" (ya validado por el modal)
  room: string;
  allergies: string;
  medicalNotes: string;
}

function slugifyName(fullName: string): string {
  return fullName
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
}

function formatBirthDate(birthDate: string): string {
  const [day, month, year] = birthDate.trim().split("/").map(Number);
  return `${day} ${MONTHS_ES[month - 1]} ${year}`;
}

export function ageFromBirthDate(birthDate: string): number {
  const [day, month, year] = birthDate.trim().split("/").map(Number);
  const birth = new Date(year, month - 1, day);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

// Mapea los datos del modal "Agregar niño" a un MockKid del grid (patrón de SPEC 02).
export function buildMockKid(input: NewKidInput, existingKids: MockKid[]): MockKid {
  const baseSlug = slugifyName(input.fullName);
  const taken = new Set(existingKids.map((kid) => kid.id));
  let id = baseSlug;
  let counter = 2;
  while (taken.has(id)) {
    id = `${baseSlug}-${counter}`;
    counter += 1;
  }

  const firstName = input.fullName.trim().split(/\s+/)[0];
  const [color, textColor] =
    AVATAR_PALETTE[existingKids.length % AVATAR_PALETTE.length];
  const age = ageFromBirthDate(input.birthDate);
  const firstAllergy = input.allergies.trim().split(",")[0].trim();

  const notes = [input.allergies.trim(), input.medicalNotes.trim()]
    .filter(Boolean)
    .join(" ");

  const now = new Date();
  const admission = `${MONTHS_ES[now.getMonth()]} ${now.getFullYear()}`;

  return {
    id,
    firstName,
    fullName: input.fullName.trim(),
    initials: firstName.charAt(0),
    avatarColor: color,
    avatarTextColor: textColor,
    age,
    ageLabel: `${age} ${age === 1 ? "año" : "años"}`,
    room: input.room,
    linkedParentsLabel: "sin padres vinculados",
    tag: firstAllergy
      ? { type: "allergy", label: firstAllergy.toUpperCase() }
      : undefined,
    allergiesNote: notes || undefined,
    birthDate: formatBirthDate(input.birthDate),
    admission,
    parents: [],
  };
}

// Mapea los datos del modal "Vincular padre" a un MockParent (patrón de SPEC 05).
export function buildMockParent(input: NewParentInput, existingParents: MockParent[]): MockParent {
  const baseSlug = slugifyName(input.name);
  const taken = new Set(existingParents.map((parent) => parent.id));
  let id = baseSlug;
  let counter = 2;
  while (taken.has(id)) {
    id = `${baseSlug}-${counter}`;
    counter += 1;
  }
  const firstName = input.name.trim().split(/\s+/)[0];
  const [color] = AVATAR_PALETTE[existingParents.length % AVATAR_PALETTE.length];
  return {
    id,
    name: input.name.trim(),
    relation: input.relation,
    initials: firstName.charAt(0),
    avatarColor: color,
    status: "pending",
    note: `invitación enviada (${input.invitationCode})`,
  };
}

// MOCK_KIDS: temporal, SOLO para el feed (FeedList/NewPostModal aún no migran
// a BD — SPEC 10 migró /kids). Borrar cuando el feed lea children de Supabase.
export const MOCK_KIDS: MockKid[] = [
  {
    id: "mateo-fernandez",
    firstName: "Mateo",
    fullName: "Mateo Fernández",
    initials: "M",
    avatarColor: "#A9D9E8",
    avatarTextColor: "#1F7A93",
    age: 3,
    ageLabel: "3 años",
    room: "Soles",
    linkedParentsLabel: "2 padres vinculados",
    tag: { type: "allergy", label: "MANÍ" },
    allergiesNote:
      "Alergia al maní. Evitar frutos secos. Lleva inhalador en la mochila.",
    birthDate: "12 mar 2022",
    admission: "feb 2025",
    parents: [
      {
        id: "parent-lucia",
        name: "Lucía Fernández",
        relation: "Mamá",
        initials: "L",
        avatarColor: "#C9B6E8",
        status: "active",
        note: "activa",
      },
      {
        id: "parent-diego",
        name: "Diego Fernández",
        relation: "Papá",
        initials: "D",
        avatarColor: "#A9C7E8",
        status: "pending",
        note: "invitación enviada",
      },
    ],
  },
  {
    id: "sofia-mendez",
    firstName: "Sofía",
    fullName: "Sofía Méndez",
    initials: "S",
    avatarColor: "#F4B8CC",
    avatarTextColor: "#C44A7A",
    age: 2,
    ageLabel: "2 años",
    room: "Soles",
    linkedParentsLabel: "1 padre vinculado",
    birthDate: "5 jul 2023",
    admission: "mar 2025",
    parents: [
      {
        id: "parent-ana",
        name: "Ana Méndez",
        relation: "Mamá",
        initials: "A",
        avatarColor: "#F2937A",
        status: "active",
        note: "activa",
      },
    ],
  },
  {
    id: "benjamin-ruiz",
    firstName: "Benjamín",
    fullName: "Benjamín Ruiz",
    initials: "B",
    avatarColor: "#B9DEC4",
    avatarTextColor: "#3E8B62",
    age: 3,
    ageLabel: "3 años",
    room: "Soles",
    linkedParentsLabel: "2 padres vinculados",
    birthDate: "30 ene 2022",
    admission: "feb 2025",
    parents: [
      {
        id: "parent-maria",
        name: "María Ruiz",
        relation: "Mamá",
        initials: "M",
        avatarColor: "#A9C7E8",
        status: "active",
        note: "activa",
      },
      {
        id: "parent-jorge",
        name: "Jorge Ruiz",
        relation: "Papá",
        initials: "J",
        avatarColor: "#F4DC8E",
        status: "active",
        note: "activa",
      },
    ],
  },
  {
    id: "valentina-soto",
    firstName: "Valentina",
    fullName: "Valentina Soto",
    initials: "V",
    avatarColor: "#F4DC8E",
    avatarTextColor: "#9A7B1E",
    age: 2,
    ageLabel: "2 años",
    room: "Soles",
    linkedParentsLabel: "sin padres vinculados",
    tag: { type: "warning", label: "VINCULAR" },
    birthDate: "18 oct 2023",
    admission: "jun 2025",
    parents: [],
  },
  {
    id: "tomas-diaz",
    firstName: "Tomás",
    fullName: "Tomás Díaz",
    initials: "T",
    avatarColor: "#C9B6E8",
    avatarTextColor: "#7B5FC0",
    age: 3,
    ageLabel: "3 años",
    room: "Soles",
    linkedParentsLabel: "1 padre vinculado",
    tag: { type: "allergy", label: "LACTOSA" },
    allergiesNote: "Intolerancia a la lactosa. Llevar bebida vegetal de repuesto.",
    birthDate: "22 abr 2022",
    admission: "feb 2025",
    parents: [
      {
        id: "parent-carla",
        name: "Carla Díaz",
        relation: "Mamá",
        initials: "C",
        avatarColor: "#B9DEC4",
        status: "active",
        note: "activa",
      },
    ],
  },
  {
    id: "emma-castro",
    firstName: "Emma",
    fullName: "Emma Castro",
    initials: "E",
    avatarColor: "#F4B8CC",
    avatarTextColor: "#C44A7A",
    age: 2,
    ageLabel: "2 años",
    room: "Soles",
    linkedParentsLabel: "1 padre vinculado",
    birthDate: "9 sep 2023",
    admission: "abr 2025",
    parents: [
      {
        id: "parent-pablo",
        name: "Pablo Castro",
        relation: "Papá",
        initials: "P",
        avatarColor: "#A9D9E8",
        status: "active",
        note: "activa",
      },
    ],
  },
  {
    id: "lucas-romero",
    firstName: "Lucas",
    fullName: "Lucas Romero",
    initials: "L",
    avatarColor: "#A9D9E8",
    avatarTextColor: "#1F7A93",
    age: 3,
    ageLabel: "3 años",
    room: "Soles",
    linkedParentsLabel: "1 padre vinculado",
    birthDate: "14 dic 2021",
    admission: "feb 2025",
    parents: [
      {
        id: "parent-soledad",
        name: "Soledad Romero",
        relation: "Mamá",
        initials: "S",
        avatarColor: "#C9B6E8",
        status: "active",
        note: "activa",
      },
    ],
  },
  {
    id: "olivia-vega",
    firstName: "Olivia",
    fullName: "Olivia Vega",
    initials: "O",
    avatarColor: "#B9DEC4",
    avatarTextColor: "#3E8B62",
    age: 2,
    ageLabel: "2 años",
    room: "Soles",
    linkedParentsLabel: "1 padre vinculado",
    birthDate: "27 feb 2023",
    admission: "may 2025",
    parents: [
      {
        id: "parent-marcos",
        name: "Marcos Vega",
        relation: "Papá",
        initials: "M",
        avatarColor: "#F4DC8E",
        status: "active",
        note: "activa",
      },
    ],
  },
];
