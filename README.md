# 🐾 Pet Grooming System

Web app para sa isang pet grooming shop: booking calendar para sa customers, appointments, status board, billing, at reports.

**Stack:** Next.js 15 · TypeScript · Tailwind CSS v4 · Prisma · SQLite (local) · Lucide icons

Design system: tingnan ang [DESIGN.md](DESIGN.md).

---

## Paano patakbuhin sa VS Code (localhost)

### Kailangan muna
- [Node.js](https://nodejs.org) **v20 o mas bago** (LTS)
- [Git](https://git-scm.com)
- [VS Code](https://code.visualstudio.com)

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
3. Setup (isang beses lang). Gagawa ito ng `.env`, database, at sample data:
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
Kung gusto mong makuha ang bagong sample data (hal. sample appointments ngayong araw at 30 araw na history para sa Reports), **buburahin nito ang lahat ng data sa local database mo**:
```bash
npm run db:reset
```

### Iba pang commands
| Command | Gamit |
|---|---|
| `npm run db:studio` | Buksan ang database sa browser (Prisma Studio) |
| `npm run db:reset` | Burahin lahat ng data at ibalik ang sample data |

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

Ang `test:e2e` ay gumagawa ng sariling database (`prisma/e2e.db`), kaya hindi nagagalaw ang data mo.

## Backup ng database

```
npm run db:backup
```

Napupunta sa `backups/` at itinatago ang huling 14. Kopyahin paminsan-minsan sa ibang lugar (Google Drive, USB).
