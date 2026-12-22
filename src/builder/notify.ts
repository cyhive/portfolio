// Emails contact-form messages to the admin using FormSubmit (https://formsubmit.co),
// a free form-to-email service. The first message to a new address sends an
// activation email that the recipient must confirm once.

export interface InquiryEmail {
  name: string;
  email: string;
  company?: string;
  projectType?: string;
  budgetRange?: string;
  timeline?: string;
  message: string;
}

/** Accepts a normal email address, or the random alias FormSubmit gives after activation. */
export function isValidNotifyTarget(v: string): boolean {
  const t = v.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) || /^[a-zA-Z0-9]{16,64}$/.test(t);
}

export async function emailInquiry(target: string, siteName: string, data: InquiryEmail): Promise<void> {
  const to = target.trim();
  if (!isValidNotifyTarget(to)) throw new Error('The notification email address is not valid.');
  const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      _subject: `New enquiry from ${data.name} — ${siteName}`,
      _replyto: data.email,
      _template: 'table',
      _captcha: 'false',
      Name: data.name,
      Email: data.email,
      Company: data.company || '—',
      'Project type': data.projectType || '—',
      Budget: data.budgetRange || '—',
      Timeline: data.timeline || '—',
      Message: data.message,
      'Sent from': window.location.origin,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
  if (!res.ok || String(body.success) !== 'true') {
    throw new Error(body.message || `Email service error (${res.status}).`);
  }
}
