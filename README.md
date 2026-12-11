# Ascreports

A personal astrology web app with private accounts, multiple saved people, 18 divisional charts, 36 dashas, strengths, annual charts and complete practitioner reports. Modern Manrope typography, a soft neumorphic menu, a consistent light theme, custom Clerk form styling and an installable app shell. Shared compact spacing keeps navigation, page headers, cards, forms and tables efficient on desktop and mobile; long calculation tables retain their complete content.

## Run

Node.js 22 or newer:

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:4173. `npm run build` creates the self-contained `dist` output for Vercel. Application source lives in `web`; generated output is ignored by Git. Calculation libraries and fonts are bundled.

## Accounts and data

Authentication uses Clerk’s sign-in, public signup, recovery and account-management components. Supabase stores private chart workspaces and screenshots using the native Clerk integration. Each account can create and edit multiple people/charts. Database policies isolate accounts; revision checks detect changes from another device.

**Clerk sign-in and the Supabase private workspace schema are configured for the deployed personal app.** The native Clerk integration is enabled in both services, and the latest SQL migration has been applied. [SUPABASE_SETUP.md](SUPABASE_SETUP.md) documents the configuration for future deployments. No Clerk secret key or Supabase service-role key is needed in the browser app. The current Clerk development instance supports personal testing on the Vercel subdomain; Clerk production requires a custom domain you own.

Local data is not silently uploaded after login. To transfer from the earlier app, export a workspace backup and import it into your new account. Screenshots are attached separately.

## Gochar explorer

- Choose a date/time from years 1–9998, timezone and optional UTC offset for repeated/historical local times.
- Read from natal Lagna, Moon, Sun, AL, UL, AK, AmK or Ghatika Lagna.
- All planets, slow planets, nodes, classical planets, faster planets or a custom selection.
- Swiss Ephemeris 2.02.01 / DE431, true Spica and Swiss Lahiri/KP ayanamsas and classical graha/Jaimini rasi aspects.
- Natal overlay, Rasi sky chart, natal divisional matrix, nakshatras/padas/star/sub-lords, Tara count, SAV/BAV support, Jaimini contacts and comparison dates.
- One- to 24-month ingress calendars, plus previous/next-day and now controls.
- PDF, HTML and JSON gochar exports, plus an optional selected-gochar widget in the full report.

Transit planets remain in Rasi; divisional rows remain natal, as required by the original brief. Distant historical/future calculations have lower ephemeris confidence.

## Reports and calculations

Reports focus on calculation data: all 18 vargas, 32 natal plus 4 annual dasha systems, strengths, SAV/BAV, KP, lagnas/upagrahas, Jaimini and annual Sahams/Sarvatobhadra. System pages and report sections contain reference tables rather than generated predictions. Automatic summaries, year-by-year readings, near-term interpretation prose and synthesis sections are excluded, including from older saved report settings.

PDF and printable HTML use a compact header, several charts per page, separately labeled dasha calendars in two columns, and flowing tables with repeating headers. Long calendars continue with every row and precise UTC timestamp retained. Select annual years individually or in ranges; page count grows with the data selected. No page cap silently truncates a chart, year or table. Optional notes are included only when you enter text. A full one-year regression fixture with 37 chart diagrams and 1,587 source table rows decreased from 188 PDF pages to 59.

Charts and tables show R (retrograde), E (exalted) and D (debilitated), including annual charts and PDF/SVG/HTML exports. Dignity is evaluated in each varga; motion belongs to that chart’s instant. Per-person calculation settings cover nodes, ayanamsa, D7/D10/D16/D24/D60 variants, sunrise, the special-lagna Sun and arudhas. Annual timing defaults to an exact tropical return, and accepts a year-specific verified UTC return without changing other years.

See [CALCULATIONS.md](CALCULATIONS.md) for calculation variants, source priority, accuracy boundaries and references. JHora/practitioner imports remain authoritative. Direct PDF uses a Latin font; Unicode HTML supports Print / Save PDF for other scripts.

## Deployment

Personal project: [NotFieldgamer/ascreports](https://github.com/NotFieldgamer/ascreports) (private). Live app: [ascreports.vercel.app](https://ascreports.vercel.app). Vercel project: `ascreports` in `notfieldgamers-projects`. Production output is `dist`; settings are in `vercel.json`. Add `PUBLIC_CLERK_PUBLISHABLE_KEY`, `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel and redeploy when ready.

```powershell
npm run check
npm test
npm run build
vercel --prod
```

The GitHub workflow runs syntax checks, tests and a production build on pushes and pull requests. Tests cover real PostgreSQL RLS through PGlite, fresh/upgrade Clerk migrations, cross-account storage policies, session-bound tokens, revision-safe saving, timezone/DST handling, gochar boundaries and original calculations/reports. Live Clerk signup, verification, recovery and cross-device saving need the actual project configuration before they can be verified.

Read [SECURITY.md](SECURITY.md) for the account/private-data model. Keep `.env.local`, `.vercel`, credentials and user exports out of Git.

The application is AGPL-3.0-or-later. The GitHub repository remains private; the deployed site offers its corresponding application source as a ZIP, excluding credentials and personal chart data. Scientific ephemeris assets (~34 MB) are cached after the first load. See CALCULATIONS.md for verification limits.
