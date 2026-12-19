/**
 * Email template for parent invitations (SPEC 11).
 * HTML tables + inline CSS for email client compatibility.
 * Palette matches the app: #FBF4EC background, #F4977E → #EE8164 gradient accents.
 */

interface InvitationEmailProps {
  parentName: string;
  childName: string;
  relationship: "father" | "mother" | "guardian";
  code: string;
  expiresAt: string; // ISO string
}

const RELATIONSHIP_LABEL: Record<InvitationEmailProps["relationship"], string> = {
  father: "Papá",
  mother: "Mamá",
  guardian: "Tutor/a",
};

const RELATIONSHIP_PHRASE: Record<InvitationEmailProps["relationship"], string> = {
  father: "Como papá de",
  mother: "Como mamá de",
  guardian: "Como tutor/a de",
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderInvitationEmail({
  parentName,
  childName,
  relationship,
  code,
  expiresAt,
}: InvitationEmailProps): string {
  const safeParent = escapeHtml(parentName);
  const safeChild = escapeHtml(childName);
  const expiryDate = formatDate(expiresAt);
  const activateUrl = `${process.env.NEXT_PUBLIC_APP_URL}/auth/activate-account?code=${encodeURIComponent(code)}`;
  const relationshipLabel = RELATIONSHIP_LABEL[relationship];
  const relationshipPhrase = RELATIONSHIP_PHRASE[relationship];

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invitación a Open DayCare</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5EEE3; font-family: Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased;">
  <!-- Preheader -->
  <div style="display: none; max-height: 0; max-width: 0; opacity: 0; overflow: hidden;">
    Tu código de invitación para vincular a ${safeChild} está listo: ${code}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F5EEE3; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 560px; background-color: #FBF4EC; border: 1px solid #ECE0D0; border-radius: 24px; overflow: hidden;">

          <!-- Header -->
          <tr>
            <td style="padding: 36px 40px 8px 40px; text-align: center;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                <tr>
                  <td style="background-color: #F4977E; border-radius: 12px; padding: 10px 18px; font-size: 20px; font-weight: bold; color: #FFFFFF; letter-spacing: 0.5px;">
                    ☀ Open DayCare
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding: 16px 40px 0 40px; font-size: 22px; font-weight: bold; color: #6E6359; text-align: center;">
              ¡Hola, ${safeParent}!
            </td>
          </tr>

          <!-- Intro text -->
          <tr>
            <td style="padding: 12px 40px 0 40px; font-size: 15px; line-height: 24px; color: #6E6359; text-align: center;">
              La guardería te invitó a formar parte de la comunidad de tu pequeño.
              ${relationshipPhrase} <strong style="color: #4E72C8;">${safeChild}</strong>,
              usa el siguiente código para crear tu cuenta y seguir su día a día:
            </td>
          </tr>

          <!-- Code box -->
          <tr>
            <td style="padding: 24px 40px 0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FBF1D6; border: 2px dashed #E6D08A; border-radius: 16px;">
                <tr>
                  <td style="padding: 20px 16px 4px 16px; font-size: 12px; font-weight: bold; letter-spacing: 1px; color: #A88526; text-align: center;">
                    CÓDIGO DE INVITACIÓN
                  </td>
                </tr>
                <tr>
                  <td style="padding: 4px 16px 6px 16px; font-size: 34px; font-weight: bold; letter-spacing: 7px; color: #8A7234; text-align: center;">
                    ${escapeHtml(code)}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 16px 20px 16px; font-size: 13px; color: #A88526; text-align: center;">
                    Vence el ${expiryDate}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA button -->
          <tr>
            <td align="center" style="padding: 28px 40px 0 40px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td align="center" bgcolor="#EE8164" style="border-radius: 14px;">
                    <a href="${activateUrl}"
                       style="display: block; padding: 15px 24px; font-size: 15px; font-weight: bold; color: #FFFFFF; text-decoration: none; border-radius: 14px; background-color: #EE8164;">
                      Activar mi cuenta →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Fallback link -->
          <tr>
            <td style="padding: 12px 40px 0 40px; font-size: 13px; line-height: 20px; color: #A89A8B; text-align: center;">
              ¿El botón no funciona? Copia y pega este enlace en tu navegador:<br />
              <a href="${activateUrl}" style="color: #4E72C8; word-break: break-all;">${activateUrl}</a>
            </td>
          </tr>

          <!-- Info banner -->
          <tr>
            <td style="padding: 28px 40px 0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #E3ECFB; border-radius: 14px;">
                <tr>
                  <td style="padding: 14px 18px; font-size: 13px; line-height: 20px; color: #3F5694; text-align: center;">
                    ℹ️ Al activar tu cuenta con el código, quedarás vinculado como
                    <strong>${relationshipLabel}</strong> de ${safeChild} y verás su feed.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 28px 40px 0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr><td style="border-top: 1px solid #ECE0D0;"></td></tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 16px 40px 32px 40px; font-size: 12px; line-height: 18px; color: #A89A8B; text-align: center;">
              Si no reconoces esta invitación, ignora este correo.<br />
              Enviado por Open DayCare · Este código expira el ${expiryDate}.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
