# 🐾 Pet Grooming System

Web app para sa isang pet grooming shop: booking calendar para sa customers, appointments, status board, billing, at reports.

**Stack:** Next.js 15 · TypeScript · Tailwind CSS v4 · Prisma · PostgreSQL (Neon) · Lucide icons · Netlify

Design system: tingnan ang [DESIGN.md](DESIGN.md).

---

## Paano patakbuhin sa VS Code (localhost)

### Kailangan muna
- [Node.js](https://nodejs.org) **v20 o mas bago** (LTS)
- [Git](https://git-scm.com)
- [VS Code](https://code.visualstudio.com)

### Database (libre, sa Neon)
1. Gumawa ng libreng account sa [neon.tech](https://neon.tech) at gumawa ng project (Region: **Singapore**, pinakamalapit sa PH).
2. Sa project, pumunta sa **Databases → New database** at gumawa ng `devdb`. Ito ang para sa localhost at sample data.
   Ang `neondb` na kasama na ay para sa **totoong shop** (production). Huwag itong gamitin sa testing.
3. Pindutin ang **Connect**, piliin ang database na `devdb`, at kopyahin ang dalawang link:
   - naka-on ang **Connection pooling** → `DATABASE_URL`
   - naka-off ang **Connection pooling** → `DIRECT_URL`

### Steps
1. I-clone ang repo. Sa VS Code: `Ctrl+Shift+P` → **Git: Clone** → idikit ang URL ng repo.
   O sa terminal:
   ```bash
   git clone https://github.com/0x-prv/pet-grooming-system.git
   cd pet-grooming-system
   ```
2. Buksan ang terminal sa VS Code (`` Ctrl+` ``) at i-install ang dependencies:
   ```bash
   npm install
   ```
3. Setup (isang beses lang). Ang unang takbo ay gagawa ng `.env` at hihinto. Buksan ang `.env`, ilagay ang `DATABASE_URL` at `DIRECT_URL` ng `devdb`, tapos patakbuhin ulit:
   ```bash
   npm run setup
   ```
4. Patakbuhin:
   ```bash
   npm run dev
   ```
5. Buksan sa browser: **http://localhost:3000**

### Sample na login (password: `password123`)
| Email | Role |
|---|---|
| admin@shop.com | Admin (Owner) |
| reception@shop.com | Receptionist |
| joy@shop.com | Groomer |
| mark@shop.com | Groomer |

> **Bago gamitin ng totoong shop:** mag-login bilang admin, palitan ang password sa **Palitan ang password**, gawin ang account ng bawat staff sa **Staff**, at i-disable ang mga sample na account. Ilagay ang pangalan, oras at numero ng shop sa **Settings**.

### Kapag may bagong update
```bash
git pull
npm install
npx prisma migrate deploy
npm run dev
```
Kung gusto mong makuha ang bagong sample data, **buburahin nito ang lahat ng data sa database na nasa `.env`** (siguraduhing `devdb` ito):
```bash
npm run db:reset
```

> **Galing sa lumang SQLite na bersyon?** Postgres na ang gamit. Kopyahin ang `DATABASE_URL` at `DIRECT_URL` mula sa `.env.example` papunta sa `.env` mo, ilagay ang mga link ng `devdb` galing Neon, tapos `npm run setup`. Hindi na kailangan ang `prisma/dev.db`.

### Iba pang commands
| Command | Gamit |
|---|---|
| `npm run db:studio` | Buksan ang database sa browser (Prisma Studio) |
| `npm run db:reset` | Burahin lahat ng data at ibalik ang sample data |
| `npm run db:backup` | I-save ang buong database bilang JSON sa `backups/` |
| `npm run create-admin -- "Pangalan" email "password"` | Gumawa ng admin sa bagong database (para sa totoong shop) |

---

## Mga Pages
| URL | Para kanino |
|---|---|
| `/` | Public homepage ng shop |
| `/book` | Booking calendar ng customer |
| `/login` | Staff login |
| `/dashboard` | Lahat ng staff |
| `/appointments`, `/queue` | Lahat ng staff |
| `/customers`, `/payments` | Admin, Receptionist |
| `/services`, `/reports`, `/staff`, `/settings` | Admin lang |

## Progress
- [x] **Step 1:** Project setup, database, login per role
- [x] **Redesign:** design system (DESIGN.md), price board sa homepage, timeline sa dashboard
- [x] **Step 2:** Customers at pets (search, profiles, grooming history)
- [x] **Step 3:** Services at pricing (bulk price edit, ordering, deactivate)
- [x] **Step 4:** Appointment calendar + customer booking calendar (`/book`), approve ng online bookings
- [x] **Step 5:** Status board (check in → grooming → ready → pickup, walk-in, auto-refresh)
- [x] **Step 6:** Billing at resibo (checkout, discount, cash/GCash/Maya/card, printable na resibo, payments report)
- [x] **Step 7:** Dashboard at reports (kita bawat araw, services, groomers, paraan ng bayad, CSV export)
- [x] **Step 8:** Staff at settings (accounts, roles, reset/palit ng password, disable, oras ng shop, on/off ng online booking)
- [x] **Step 9a:** Automated tests, security headers, login/booking limit, backup
- [ ] **Step 9b:** Deploy sa hosting

## Tests

```
npm test            # unit tests (mabilis, walang database)
npm run test:e2e    # browser tests; ihinto muna ang `npm run dev`
```

Para sa `test:e2e`, gumawa ng hiwalay na database sa Neon na `e2etest` at ilagay ang link nito sa `.env` bilang `E2E_DATABASE_URL`. **Binubura ng tests ang laman nito**, kaya ayaw nitong tumakbo kapag walang "e2e" o "test" sa pangalan ng database.

## Backup ng database

```
npm run db:backup
```

Napupunta sa `backups/` bilang JSON at itinatago ang huling 14. Kopyahin paminsan-minsan sa ibang lugar (Google Drive, USB). May sarili ring **Restore** ang Neon para sa mga nakaraang oras.

## Deploy sa Netlify (libre)

1. **Production database:** sa Neon, pindutin ang **Connect**, piliin ang `neondb`, at kopyahin ang pooled at direct na link.
2. **Unang admin:** sa computer mo, patakbuhin ito gamit ang production links (PowerShell):
   ```powershell
   $env:DATABASE_URL="<pooled link ng neondb>"; $env:DIRECT_URL="<direct link ng neondb>"
   npx prisma migrate deploy
   npm run create-admin -- "Pangalan ng Owner" owner@email.com "mahabang-password"
   ```
   Isara ang terminal pagkatapos para mawala ang production links.
3. **Netlify:** gumawa ng libreng account sa [netlify.com](https://netlify.com) → **Add new project → Import an existing project → GitHub** → piliin ang `pet-grooming-system`.
4. Bago i-deploy, sa **Environment variables**, idagdag:
   | Key | Value |
   |---|---|
   | `DATABASE_URL` | pooled link ng `neondb` |
   | `DIRECT_URL` | direct link ng `neondb` |
   | `SESSION_SECRET` | mahabang random string (iba sa `.env` mo) |
5. **Deploy.** Ang link ay parang `https://pangalan.netlify.app`. Mapapalitan ang pangalan sa **Project configuration → Change project name**.
6. Mag-login, punan ang **Settings**, idagdag ang services at staff.

Bawat `git push` sa `main` ay kusang magde-deploy, at ia-apply ang mga bagong migration sa Neon.

> Libre ang Neon at Netlify para sa maliit na shop. Natutulog ang Neon kapag walang gumagamit, kaya puwedeng ilang segundo ang unang bukas pagkatapos ng matagal na walang gumagamit.
