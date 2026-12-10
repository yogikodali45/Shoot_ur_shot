import "server-only";

type Email = { to: string; subject: string; html: string; text: string };

/** Brevo transactional API: https://developers.brevo.com/reference/sendtransacemail */
export async function sendEmail({ to, subject, html, text }: Email): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    console.error("email skipped: BREVO_API_KEY / BREVO_SENDER_EMAIL missing");
    return false;
  }
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: senderEmail, name: process.env.BREVO_SENDER_NAME || "shoot ur shot" },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!res.ok) {
      console.error("brevo send failed", res.status, (await res.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (e) {
    console.error("brevo send crashed", e);
    return false;
  }
}
