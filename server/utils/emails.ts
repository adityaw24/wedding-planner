import type { ReminderSection } from "../../shared/reminders";

export type Email = { subject: string; text: string; html: string };

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

// Mail apps ignore style sheets and web fonts, so styles are inline and headings fall back to Georgia.
const SANS = "font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "font-family:Gloock,Georgia,'Times New Roman',serif;font-weight:400";
const INK = "#211a21";
const MUTED = "#6a5867";

const paragraph = (text: string) => `<p style="margin:0 0 16px;${SANS};font-size:16px;line-height:1.6;color:${INK}">${escape(text)}</p>`;

/** The cell carries the color, so the button also shows in Outlook, which ignores padding on links. */
const button = (label: string, url: string) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px"><tr>
<td bgcolor="#bd1a69" style="border-radius:10px"><a href="${escape(url)}" style="display:inline-block;padding:14px 28px;${SANS};font-size:16px;font-weight:600;line-height:1.25;color:#ffffff;text-decoration:none">${escape(label)}</a></td>
</tr></table>`;

type Layout = { origin: string; title: string; preview: string; body: string; footer: string };

const layout = ({ origin, title, preview, body, footer }: Layout) => `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#fdf2f7">
<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fdf2f7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td bgcolor="#bd1a69" style="border-radius:24px 24px 0 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="top" style="padding:32px 0 32px 28px">
<p style="margin:0 0 12px;${SANS};font-size:14px;font-weight:600;color:#ffd84a">Wedding Planner</p>
<h1 style="margin:0;${SERIF};font-size:32px;line-height:1.15;color:#ffffff">${escape(title)}</h1>
</td>
<td width="46%" align="right" valign="bottom" style="padding-top:16px;font-size:0;line-height:0"><img src="${escape(origin)}/email/penjor.png" width="240" alt="" style="display:block;width:100%;max-width:240px;height:auto;border:0"></td>
</tr></table>
</td></tr>
<tr><td bgcolor="#ffffff" style="padding:28px 28px 12px;border-radius:0 0 24px 24px">${body}</td></tr>
<tr><td style="padding:20px 28px;${SANS};font-size:13px;line-height:1.6;color:${MUTED}">${escape(footer)}</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

type Action = {
  origin: string; name: string; subject: string; title: string;
  text: string; label: string; url: string; note: string; footer: string;
};

/** An email that asks for one thing: open this link. */
function actionEmail({ origin, name, subject, title, text, label, url, note, footer }: Action): Email {
  const link = `<p style="margin:0 0 16px;${SANS};font-size:13px;line-height:1.6;color:${MUTED}">${escape(note)} Kalau tombolnya tidak bisa dibuka, salin link ini ke browser:<br><a href="${escape(url)}" style="color:#bd1a69;word-break:break-all">${escape(url)}</a></p>`;
  return {
    subject,
    text: `Halo ${name},\n\n${text}\n\n${label}:\n${url}\n\n${note}\n\n${footer}`,
    html: layout({ origin, title, preview: text, footer, body: paragraph(`Halo ${name},`) + paragraph(text) + button(label, url) + link }),
  };
}

type Person = { origin: string; name: string };

export const verificationEmail = (person: Person, url: string) => actionEmail({
  ...person, url,
  subject: "Verifikasi email kamu",
  title: "Satu langkah lagi",
  text: "Aktifkan akunmu untuk mulai mengatur tugas, budget, vendor, dan tamu.",
  label: "Aktifkan akun",
  note: "Link berlaku 24 jam.",
  footer: "Abaikan email ini kalau kamu tidak mendaftar.",
});

export const resetPasswordEmail = (person: Person, url: string) => actionEmail({
  ...person, url,
  subject: "Atur ulang password",
  title: "Buat password baru",
  text: "Kami menerima permintaan untuk mengatur ulang password akunmu.",
  label: "Buat password baru",
  note: "Link berlaku 1 jam dan hanya bisa dipakai sekali.",
  footer: "Abaikan email ini kalau kamu tidak memintanya. Password lamamu tetap berlaku.",
});

export const existingAccountEmail = (person: Person) => actionEmail({
  ...person,
  url: `${person.origin}/masuk`,
  subject: "Kamu sudah punya akun",
  title: "Kamu sudah punya akun",
  text: "Ada yang mencoba mendaftar dengan email ini, padahal akunnya sudah ada. Kalau itu kamu, langsung masuk saja.",
  label: "Masuk",
  note: "Lupa password? Pilih \"Lupa password\" di halaman masuk.",
  footer: "Abaikan email ini kalau itu bukan kamu. Akunmu tidak berubah.",
});

export function reminderEmail({ origin, name }: Person, sections: ReminderSection[]): Email {
  const count = sections.flatMap((s) => s.groups.flatMap((g) => g.items)).length;
  const intro = `Ada ${count} hal yang perlu diperhatikan.`;
  const footer = "Pengingat bisa dimatikan di halaman Pengaturan pernikahan.";
  const url = (section: ReminderSection) => `${origin}/w/${section.weddingId}`;

  const text = sections.map((section) => [
    section.title,
    ...section.groups.map((group) => [`${group.heading}:`, ...group.items.map((item) => `- ${item}`)].join("\n")),
    `Buka: ${url(section)}`,
  ].join("\n\n")).join("\n\n");

  const html = sections.map((section) => {
    const groups = section.groups.map((group) => {
      const [field, ink, line] = group.late ? ["#b82a19", "#ffffff", "#d4695b"] : ["#ffd84a", "#360720", "#e3b92e"];
      const rows = group.items.map((item) =>
        `<tr><td style="padding:10px 0;border-top:1px solid ${line};${SANS};font-size:16px;line-height:1.5;color:${ink}">${escape(item)}</td></tr>`).join("");
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 0"><tr><td bgcolor="${field}" style="padding:16px 20px 8px;border-radius:16px">
<p style="margin:0 0 10px;${SERIF};font-size:20px;line-height:1.25;color:${ink}">${escape(group.heading)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>
</td></tr></table>`;
    }).join("");
    return `<h2 style="margin:24px 0 0;${SERIF};font-size:24px;line-height:1.25;color:${INK}">${escape(section.title)}</h2>${groups}<div style="height:16px"></div>${button("Buka di planner", url(section))}`;
  }).join("");

  return {
    subject: "Pengingat persiapan pernikahan",
    text: `Halo ${name},\n\n${intro}\n\n${text}\n\n${footer}`,
    html: layout({ origin, title: "Jangan sampai terlewat", preview: intro, footer, body: paragraph(`Halo ${name},`) + paragraph(intro) + html }),
  };
}
