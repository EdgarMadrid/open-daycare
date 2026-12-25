// Email de soporte para "Ayuda y soporte" en /family/account (SPEC 16).
export const DEFAULT_SUPPORT_EMAIL = "soporte@opendaycare.app";

export function getSupportEmail(): string {
  return process.env.SUPPORT_EMAIL ?? DEFAULT_SUPPORT_EMAIL;
}
