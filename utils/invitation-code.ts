// Invitation code: 5 chars A-Z0-9 without ambiguous characters (0/O/1/I).
// Same format as the LinkParentModal helper (SPEC 06), used server-side in SPEC 11.
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInvitationCode(): string {
  let code = "";
  for (let i = 0; i < 5; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export const INVITATION_EXPIRY_DAYS = 7;

export function invitationExpiryDate(): Date {
  return new Date(Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
}
