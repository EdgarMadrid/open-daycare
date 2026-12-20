// Tipos de publicación compartidos por el feed, el modal y los mocks.
// Vive en su propio módulo para no acoplar componentes reales a los mocks.
export type PostType =
  | "achievement"
  | "activity"
  | "announcement"
  | "meal"
  | "nap"
  | "mood"
  | "photo";
