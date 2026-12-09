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

// Salas temporales (hardcodeadas para el modal "Agregar niño"); CRUD de salas en un spec futuro.
export const ROOMS = ["Soles", "Estrellas", "Lunas"] as const;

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
