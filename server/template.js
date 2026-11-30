// Welcome email template (HTML + plain text). Table layout and inline styles on purpose:
// that is what Gmail, Outlook and Apple Mail render reliably. Images must be absolute https URLs.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FONT = "'Bricolage Grotesque','Inter',-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
const BODY = "Inter,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

export function buildEmail(row, siteUrl, { logoSrc } = {}) {
  const handle = esc(row.handle);
  const link = `${siteUrl}/?ref=${encodeURIComponent(row.ref_code)}`;
  const logo = logoSrc ?? `${siteUrl}/logo-192.png`;   // 'cid:...' when sent as an inline attachment
  const subject = "You're on the Ratepage waitlist";
  const preheader = "You're in. Here's what happens next, and your first month is free.";

  /* ---------- plain text ---------- */
  const text = [
    `You're on the list, @${row.handle}.`,
    ``,
    `Ratepage is one link for your bio where brands see your packages and prices, send a filled-in brief and pay you directly. No commission.`,
    ``,
    `WHAT HAPPENS NEXT`,
    `1. Right now: we're building the first version.`,
    `2. Launch day: you get an email and access before everyone else.`,
    `3. Early access price: $5/month, and your first month is free.`,
    ``,
    `One quick question: what do brands ask you most often before a collab? Just reply to this email. We read every answer and it shapes what we build.`,
    ``,
    `Know other creators? Share your link: ${link}`,
    ``,
    `The Ratepage team`,
    `${siteUrl}`,
    ``,
    `You received this because you joined the waitlist at ${siteUrl}. Reply "remove" and we'll delete your data.`,
  ].join('\n');

  /* ---------- html ---------- */
  const step = (n, color, tag, tagBg, tagFg, title, body, last) => `
        <tr>
          <td valign="top" width="52" style="padding:0 0 ${last ? 0 : 22}px 0;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td width="40" height="40" align="center" valign="middle" bgcolor="${color}" style="width:40px;height:40px;border-radius:20px;background:${color};color:#ffffff;font:800 17px/40px ${FONT};text-align:center;">${n}</td>
            </tr></table>
          </td>
          <td valign="top" style="padding:0 0 ${last ? 0 : 22}px 0;">
            <span style="display:inline-block;background:${tagBg};color:${tagFg};font:600 11px/1 ${BODY};letter-spacing:.06em;text-transform:uppercase;padding:5px 10px;border-radius:999px;">${tag}</span>
            <div style="font:700 18px/1.3 ${FONT};color:#17141F;padding-top:8px;">${title}</div>
            <div style="font:400 15px/1.55 ${BODY};color:#6B6677;padding-top:3px;">${body}</div>
          </td>
        </tr>`;

  const html = `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#FBF7F0;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">${esc(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FBF7F0" style="background:#FBF7F0;">
<tr><td align="center" style="padding:28px 12px 36px;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

    <!-- header / hero -->
    <tr><td bgcolor="#17141F" style="background:#17141F;background-image:linear-gradient(135deg,#17141F 0%,#2A1F5E 100%);border-radius:26px 26px 0 0;padding:30px 32px 34px;">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        ${logo ? `<td valign="middle" style="padding-right:11px;"><img src="${esc(logo)}" width="40" height="40" alt="Ratepage" style="display:block;border:0;border-radius:12px;"></td>` : ''}
        <td valign="middle" style="font:800 22px/1 ${FONT};letter-spacing:-.03em;color:#ffffff;">rate<span style="color:#B7A6FF;">page</span>.me</td>
      </tr></table>

      <div style="padding-top:30px;">
        <span style="display:inline-block;background:#FFD84D;color:#17141F;font:700 11px/1 ${BODY};letter-spacing:.08em;text-transform:uppercase;padding:6px 12px;border-radius:999px;">Waitlist confirmed</span>
      </div>
      <h1 style="margin:14px 0 0;font:800 34px/1.08 ${FONT};letter-spacing:-.025em;color:#ffffff;">You're on the list, <span style="color:#FFD84D;">@${handle}</span>.</h1>
      <p style="margin:14px 0 0;font:400 16px/1.6 ${BODY};color:#D9D2F5;">Ratepage is one link for your bio where brands see your packages and prices, send a filled-in brief and <strong style="color:#ffffff;">pay you directly</strong>. No commission.</p>
    </td></tr>

    <!-- body card -->
    <tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #E9E2D6;border-top:0;border-radius:0 0 26px 26px;padding:34px 32px 30px;">

      <!-- timeline -->
      <div style="font:600 12px/1 ${BODY};letter-spacing:.08em;text-transform:uppercase;color:#6B6677;padding-bottom:20px;">What happens next</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${step(1, '#5B3DF5', 'Right now', '#F3EEFF', '#4527D6', 'We build the first version', 'Story, reel, post and UGC packages with prices, in one clean page.', false)}
        ${step(2, '#5B3DF5', 'Launch day', '#F3EEFF', '#4527D6', 'You get in first', "You'll get an email and access before everyone else, and a say in what we build.", false)}
        ${step(3, '#12A150', 'Early access', '#E7F7EE', '#0B7A3B', 'First month free, then $5', 'Early access members pay $5 a month, and the first month costs nothing.', true)}
      </table>

      <!-- price pill -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;">
        <tr><td bgcolor="#F7F4FF" style="background:#F7F4FF;border:1px solid #E4DBFF;border-radius:18px;padding:18px 22px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td valign="middle" style="font:600 12px/1.3 ${BODY};letter-spacing:.06em;text-transform:uppercase;color:#4527D6;">Early access price<br><span style="font:400 14px/1.5 ${BODY};letter-spacing:0;text-transform:none;color:#6B6677;">First month free</span></td>
            <td valign="middle" align="right" style="font:800 34px/1 ${FONT};letter-spacing:-.03em;color:#17141F;white-space:nowrap;"><span style="font:600 20px/1 ${FONT};color:#8B859B;text-decoration:line-through;">$10</span>&nbsp;$5<span style="font:500 14px/1 ${BODY};color:#6B6677;letter-spacing:0;"> /mo</span></td>
          </tr></table>
        </td></tr>
      </table>

      <!-- question -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;">
        <tr><td style="border-left:4px solid #FFD84D;padding:2px 0 2px 18px;">
          <div style="font:700 17px/1.35 ${FONT};color:#17141F;">One quick question</div>
          <div style="font:400 15px/1.6 ${BODY};color:#6B6677;padding-top:4px;">What do brands ask you most often before a collab? Just <strong style="color:#17141F;">reply to this email</strong>. We read every answer, and it shapes what we build.</div>
        </td></tr>
      </table>

      <!-- share -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;">
        <tr><td align="center" bgcolor="#17141F" style="background:#17141F;background-image:linear-gradient(135deg,#17141F 0%,#2A1F5E 100%);border-radius:20px;padding:26px 22px;">
          <div style="font:700 20px/1.3 ${FONT};color:#ffffff;">Know other creators?</div>
          <div style="font:400 14px/1.55 ${BODY};color:#D9D2F5;padding:6px 0 18px;">Send them your link. The most active members get access earlier.</div>
          <table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>
            <td align="center" bgcolor="#FFD84D" style="background:#FFD84D;border-radius:999px;"><a href="${esc(link)}" style="display:inline-block;padding:14px 28px;font:700 15px/1 ${BODY};color:#17141F;text-decoration:none;border-radius:999px;">Share Ratepage &rarr;</a></td>
          </tr></table>
          <div style="font:400 12px/1.5 ${BODY};color:#9C93C9;padding-top:14px;word-break:break-all;">${esc(link)}</div>
        </td></tr>
      </table>

      <!-- sign-off -->
      <div style="font:400 15px/1.6 ${BODY};color:#6B6677;padding-top:30px;">Thanks for being early,<br><strong style="color:#17141F;">The Ratepage team</strong></div>
    </td></tr>

    <!-- footer -->
    <tr><td align="center" style="padding:22px 20px 0;font:400 12px/1.6 ${BODY};color:#8B859B;">
      <a href="${esc(siteUrl)}" style="color:#5B3DF5;text-decoration:none;font-weight:600;">ratepage.me</a><br>
      You received this because you joined the waitlist at ${esc(siteUrl.replace(/^https?:\/\//, ''))}.<br>
      Reply "remove" and we'll delete your data.
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, html, text };
}
