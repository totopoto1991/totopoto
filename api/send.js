// Vercel serverless function: POST /api/send
// Sends the quote request as a formatted HTML e-mail through Resend (https://resend.com).
// Required environment variables (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY  – API key from resend.com
//   TO_EMAIL        – where requests arrive (default below)
//   FROM_EMAIL      – optional; until you verify your own domain at Resend keep "totopoto <onboarding@resend.dev>"

const TO = process.env.TO_EMAIL || 'totopoto1991@gmail.com';
const FROM = process.env.FROM_EMAIL || 'totopoto <onboarding@resend.dev>';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const isMail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

// very small in-memory rate limit (per warm instance)
const hits = new Map();
const limited = (ip) => {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 5;
};

function row(label, value) {
  if (!value) return '';
  return `<tr><td style="padding:10px 0;border-bottom:1px solid #eef0f6;color:#6b6f85;font-size:13px;width:150px;vertical-align:top">${label}</td><td style="padding:10px 0;border-bottom:1px solid #eef0f6;color:#0e1020;font-size:15px;font-weight:600">${value}</td></tr>`;
}

function template(d) {
  const chips = d.szolgaltatasok.map((s) => `<span style="display:inline-block;margin:0 6px 6px 0;padding:6px 12px;border-radius:999px;background:#e8ebff;color:#3b56f0;font-size:13px;font-weight:600">${esc(s)}</span>`).join('');
  const when = new Date().toLocaleString('hu-HU', { timeZone: 'Europe/Budapest', dateStyle: 'long', timeStyle: 'short' });
  return `<!DOCTYPE html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Új ajánlatkérés</title></head>
<body style="margin:0;padding:0;background:#f3f4f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f9;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 10px 40px rgba(14,16,32,.08)">
  <tr><td style="background:#3b56f0;background-image:linear-gradient(135deg,#4b64f7,#2a3fcc);padding:28px 32px">
    <table role="presentation" width="100%"><tr>
      <td style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-.5px">totopot<span style="color:#c9f25c">o</span><sup style="color:#c9f25c;font-size:12px">✦</sup></td>
      <td align="right" style="font-size:12px;color:#dfe4ff">${esc(when)}</td>
    </tr></table>
    <div style="margin-top:22px;font-size:13px;color:#c9f25c;font-weight:700;letter-spacing:.3px">ÚJ AJÁNLATKÉRÉS</div>
    <div style="margin-top:6px;font-size:26px;line-height:1.2;font-weight:800;color:#ffffff">${esc(d.nev)}${d.ceg ? ` <span style="font-weight:500;color:#dfe4ff">· ${esc(d.ceg)}</span>` : ''}</div>
  </td></tr>
  <tr><td style="padding:28px 32px 8px">
    <div style="font-size:13px;color:#6b6f85;margin-bottom:10px">Érdeklődés tárgya</div>
    <div>${chips || '<span style="color:#6b6f85">Nincs megadva</span>'}</div>
  </td></tr>
  <tr><td style="padding:8px 32px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row('E-mail', `<a href="mailto:${esc(d.email)}" style="color:#3b56f0;text-decoration:none">${esc(d.email)}</a>`)}
      ${row('Telefon', d.tel ? `<a href="tel:${esc(d.tel.replace(/\s/g, ''))}" style="color:#3b56f0;text-decoration:none">${esc(d.tel)}</a>` : '')}
      ${row('Cég', esc(d.ceg))}
      ${row('Tervezett keret', esc(d.keret))}
      ${row('Határidő', esc(d.hatarido))}
    </table>
  </td></tr>
  ${d.uzenet ? `<tr><td style="padding:20px 32px 4px"><div style="font-size:13px;color:#6b6f85;margin-bottom:8px">Üzenet</div>
    <div style="background:#f6f7fb;border-left:4px solid #c9f25c;border-radius:12px;padding:16px 18px;font-size:15px;line-height:1.6;color:#0e1020;white-space:pre-wrap">${esc(d.uzenet)}</div></td></tr>` : ''}
  <tr><td style="padding:24px 32px 32px">
    <a href="mailto:${esc(d.email)}?subject=${encodeURIComponent('Re: Ajánlatkérés – totopoto')}" style="display:inline-block;background:#0e1020;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 24px;border-radius:999px">Válasz az érdeklődőnek →</a>
  </td></tr>
  <tr><td style="padding:18px 32px;background:#f6f7fb;color:#8a8ea3;font-size:12px">Ez az üzenet a totopoto weboldal ajánlatkérő űrlapjáról érkezett. A „Válasz” gomb közvetlenül az érdeklődőnek ír.</td></tr>
</table></td></tr></table></body></html>`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (b.web) return res.status(200).json({ ok: true }); // honeypot: bots fill the hidden field

    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    if (limited(ip)) return res.status(429).json({ ok: false, error: 'Túl sok kérés, próbáld újra később.' });

    const d = {
      nev: clip(b.nev, 120),
      email: clip(b.email, 200),
      ceg: clip(b.ceg, 160),
      tel: clip(b.tel, 40),
      uzenet: clip(b.uzenet, 4000),
      keret: clip(b.keret, 60),
      hatarido: clip(b.hatarido, 60),
      szolgaltatasok: (Array.isArray(b.szolgaltatasok) ? b.szolgaltatasok : []).slice(0, 6).map((s) => clip(s, 40)),
    };
    if (!d.nev || !isMail(d.email)) return res.status(400).json({ ok: false, error: 'Hiányzó vagy hibás adatok.' });
    if (!process.env.RESEND_API_KEY) return res.status(500).json({ ok: false, error: 'Hiányzik a RESEND_API_KEY.' });

    const text = [
      `Új ajánlatkérés – ${d.nev}${d.ceg ? ' (' + d.ceg + ')' : ''}`,
      `E-mail: ${d.email}`, d.tel && `Telefon: ${d.tel}`,
      `Szolgáltatás: ${d.szolgaltatasok.join(', ') || '-'}`,
      d.keret && `Keret: ${d.keret}`, d.hatarido && `Határidő: ${d.hatarido}`,
      d.uzenet && `\nÜzenet:\n${d.uzenet}`,
    ].filter(Boolean).join('\n');

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: d.email,
        subject: `Új ajánlatkérés: ${d.nev} – ${d.szolgaltatasok.join(', ') || 'általános'}`,
        html: template(d),
        text,
      }),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return res.status(502).json({ ok: false });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false });
  }
};
