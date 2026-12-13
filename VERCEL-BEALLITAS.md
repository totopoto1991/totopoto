# totopoto – Vercel beállítás (kb. 10 perc)

## A mappa tartalma
- `index.html` – a weboldal
- `favicon.svg`, `logo.svg` – logó és böngészőikon
- `api/send.js` – szerverfunkció, ami az ajánlatkérést e-mailben elküldi (Resend szolgáltatással)
- `package.json` – a projekt alapadatai és függőségei

## 1. Resend fiók (e-mail küldéshez)
1. Regisztrálj a https://resend.com oldalon **a totopoto1991@gmail.com címmel** (ingyenes csomag: havi 3000 e-mail).
2. Menj az **API Keys** menübe, és hozz létre egy kulcsot („Sending access”). Másold ki, ez kell a 3. lépéshez.

> Saját domain nélkül a Resend csak a regisztrációs e-mail címedre küld, ezért fontos, hogy ezzel a címmel regisztrálj. Ha később lesz saját domained (pl. totopoto.com), azt a Resendben hitelesítve bármilyen feladócímet használhatsz.

## 2. Feltöltés a Vercelre – a leggyorsabb út (parancssor)
Szükséges: Node.js 18+ (https://nodejs.org)

```bash
cd site            # ebbe a mappába lépj
npx vercel         # első alkalommal bejelentkeztet, utána kérdésekre Enter
```

## 3. Környezeti változók
```bash
npx vercel env add RESEND_API_KEY production   # illeszd be a Resend kulcsot
npx vercel env add TO_EMAIL production         # totopoto1991@gmail.com
npx vercel --prod                              # éles telepítés
```
Ugyanez a weben is beállítható: Vercel → projekt → **Settings → Environment Variables**.

Opcionális: `FROM_EMAIL` – saját domain hitelesítése után pl. `totopoto <ajanlat@totopoto.com>`.

## Csetbot
A csetbot szabályalapú, a böngészőben fut: nincs hozzá API-kulcs, beállítás vagy költség. A válaszokat az `index.html` végén, a `KB` listában lehet szerkeszteni.

Fontos: környezeti változó módosítása után mindig kell egy **Redeploy** (Deployments → a legutóbbi → ⋯ → Redeploy), különben az oldal a régi értékekkel fut.

## Alternatíva: GitHub + Vercel import
1. Töltsd fel a mappát egy GitHub repóba.
2. https://vercel.com/new → **Import Git Repository** → válaszd ki a repót → Deploy.
3. Add hozzá a környezeti változókat (lásd 3. pont), majd **Redeploy**.
Ezután minden GitHub-módosítás automatikusan élesedik.

## Saját domain: totopoto.com
A domain már a Vercelen van regisztrálva, így a DNS-t is a Vercel kezeli.
1. Vercel → projekt → **Settings → Domains** → **Add** → `totopoto.com` (és ajánlott a `www.totopoto.com` is, átirányítással).
2. Mivel a domain a Vercelnél van, a rekordokat automatikusan beállítja, pár perc alatt él.

## Saját feladócím a Resendben (pl. ajanlat@totopoto.com)
1. Resend → **Domains → Add Domain** → `totopoto.com`.
2. A Resend által kért DNS-rekordokat (SPF/TXT, DKIM, MX a send aldomainhez) vedd fel a Vercelen: **Vercel → Domains → totopoto.com → DNS Records**.
3. Ha a Resend „Verified” állapotot mutat, állítsd be a Vercelen: `FROM_EMAIL` = `totopoto <ajanlat@totopoto.com>`, majd **Redeploy**.
Ezután bármilyen címre lehet küldeni, nem csak a regisztrációs gmailre.

## Tesztelés
Az élő oldalon küldj egy próba ajánlatkérést. Ha nem érkezik meg: Vercel → projekt → **Logs**, ott látszik a hiba oka (pl. hiányzó vagy hibás `RESEND_API_KEY`).

## Még cserélendő mintaadatok az oldalon
- A folyamat időtartamai
- Az ajánlatkérő űrlap költségkeret-kategóriái
