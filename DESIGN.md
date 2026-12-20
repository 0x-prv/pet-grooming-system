# Design System

Gabay para pare-pareho ang itsura ng lahat ng pages. Ang tokens ay nasa `src/app/globals.css`; gamitin ang mga pangalan, hindi raw hex.

## Konsepto
Ang ribbon na tinatali sa aso pagkatapos ma-groom. **Cobalt** ang kulay ng trabaho (buttons, selection, kasalukuyang ginugrooming). **Ribbon pink** ay para lang sa "tapos na / ready" at sa brand mark, kaya kapag nakita mo ang pink, ibig sabihin may handa na.

## Mga uri ng page
| Page | Mode | Panuntunan |
|---|---|---|
| `/`, `/book` | Customer (persuade) | Cobalt na itaas, Fredoka headline. Ang mismong aksyon (price board, calendar) ay nasa unang screen. |
| Staff pages | Trabaho (operate) | Ink na sidebar, maliwanag na ground, pamilyar na controls. Isang font (Nunito Sans). Walang dekorasyong animation. |

## Kulay
| Token | Gamit |
|---|---|
| `primary-*` (cobalt) | Primary button, napili, "Ginugrooming" |
| `ribbon-*` (pink) | "Ready for pickup", brand mark, "now" line sa timeline |
| `ink-900/700/500` | Heading / body / secondary text (ang `ink-400` ay para lang sa placeholder) |
| `ground`, `surface`, `surface-2`, `line` | Background, panels, hover, borders |
| `warning-*`, `danger-*`, `success-*` | Pending, error, success. Laging may kasamang text. |

Status → kulay: tingnan ang `STATUS_STYLES` sa `src/lib/constants.ts`.

## Typography
- **Fredoka** (`font-display`): headline lang sa customer pages at brand name.
- **Nunito Sans** (`font-sans`): lahat ng iba. Body 16px, line-height 1.55.
- Mga numero (presyo, oras): `tabular`.

## Components (`globals.css`)
`panel`, `btn-primary`, `btn-secondary`, `btn-ghost`, `input`, `label`, at sa `src/components/ui.tsx`: `PageHeader`, `StatusBadge`, `ComingSoon`.

## Mga patakaran
- Icons: **Lucide** lang (`lucide-react`), hindi emoji. Kapag may kasamang text ang icon, `aria-hidden`.
- Touch targets: hindi bababa sa 44px (`min-h-11`).
- Bawal: emoji bilang icon, gradient text, maliit na label sa itaas ng heading, card sa loob ng card, hilera ng malalaking number cards, modal kung hindi talaga kailangan.
- Oras at petsa: laging gamitin ang helpers sa `src/lib/format.ts` (naka-Asia/Manila).
- Respetuhin ang `prefers-reduced-motion` (naka-set na sa globals.css).
