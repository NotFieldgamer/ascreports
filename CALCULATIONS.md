# Calculation reference

Ascreports calculates locally using explicit, saved per-person conventions. Reports now use a compact, data-focused format. App setup, account storage and deployment are described in README.md and SUPABASE_SETUP.md.

## Calculated features

- Birth profiles, city presets, arbitrary coordinates, IANA timezones, historical UTC overrides and DST ambiguity checks.
- Nine planets, selectable true/osculating or mean lunar nodes, Ascendant, nakshatra/pada, Panchang, dignity and whole-sign houses.
- North and South Indian charts for D-1, D-2, D-3, D-4, D-6, D-7, D-9, D-10, D-11, D-12, D-16, D-20, D-24, D-27, D-30, D-40, D-45 and D-60; individual SVG downloads.
- All six Shadbala components, their Sthana/Kala breakdowns, rupas, required minima and ratios. Ishta/Kashta, four Vimsopaka schemes, twelve-house Bhava bala, Panchavargiya and Harsha bala.
- Complete unreduced SAV and seven BAVs, with eight-contributor prastara data in structured exports. Classical BAV totals: 48, 49, 39, 54, 56, 52, 39; SAV total: 337.
- Bhava, Hora, Ghatika, Vighati (Vidhati), Varnada/VL, Sree, Indu, Pranapada, Kunda and Bhrigu Bindu; Maandi, Gulika, Kaala, Mrityu, Artha Praharaka, Yama Ghantaka and five solar upagrahas.
- AL, A2–A11 and UL for every varga; seven/eight karakas, Karakamsa, badhaka, counted argala/virodha, Jaimini sign aspects, Pachaka/Bodhaka/Karaka/Vedhaka, and classical maraka house/lord indicators.
- Numerically solved Placidus KP cusps with star/sub-lords, using the Swiss KP ayanamsa.
- Rasi transits, concentrated malefic pressure, Jaimini-point contacts, natal varga matrix, monthly windows and ingress calendar. Transit planets are never projected into vargas.
- Seven separate system sections, four Rasi references, two references per varga, explicit relative attribution, higher-varga Moon weighting, custom practitioner notes and an editable client summary.

## Thirty-six dasha systems

Each system has its own period sequence and weights, with MD/AD/PD drill-down, reference-date selection, conditional applicability and complete natal CSV downloads.

| Category | Systems |
| --- | --- |
| Nakshatra | Vimshottari, Ashtottari, Yogini, Shodashottari, Dwadashottari, Panchottari, Shatabdika, Chaturashiti-sama, Dwisaptati-sama, Shashtihayani, Shat-trimsat-sama, Yoga Vimshottari, Lagna Vimshottari, Tara |
| Rasi | Narayana, Chara (K.N. Rao), Kalachakra, Sthira, Shoola, Trikona, Mandooka (Rath), Sandhya, Navamsa, Sudasa, Kendradi Rasi, Yogardha, Drig |
| Other | Tithi Ashtottari, Tithi Yogini, Naisargika, Karaka, Sudarshana |
| Annual | Mudda Vimshottari, Patyayini, Varsha Narayana, Varsha Yogini |

Conditional systems remain available for comparison when their eligibility test is not met. The nine requested eligibility checks remain explicit. This is a defined catalogue of 36 methods; it does not claim to implement every historical dasha variant.

## Annual charts and reports

Choose any return year **1–9998**, or enter a list/range such as `2026, 2030-2035`. Add up to 200 consecutive years per range; more batches can be added. The chosen annual year, location, Muntha convention, reference UTC times and report-year list are saved per profile. Divisional Muntha can progress each natal varga Lagna or repeat the Rasi Muntha sign in all divisions.

The numerical solver defaults to the natal Sun’s exact tropical return. Sidereal return timing remains selectable; both methods display sidereal charts. Saved annual timing choices are preserved. Unknown return modes raise an error instead of silently using tropical timing. The optional verified UTC return is stored per year and also used at the end of the preceding year’s dasha interval. Annual location is independently selectable. Each year calculates a fresh chart with all 18 vargas, planets, strengths, SAV/BAVs, KP cusps, special lagnas, upagrahas, arudhas and maraka indicators. It includes Muntha/Munthesh, five Varshesh candidates, 36 Sahams, Tajaka aspect/application candidates, four annual dasha calendars and an 81-cell annual Sarvatobhadra Chakra with Abhijit, signs, Romanized syllables, tithi classes and weekdays. Vedha geometry is supplied for final timing only.

Download one annual year as PDF/HTML/JSON, individual annual chart/chakra SVGs, or combine selected annual years with all selected natal widgets in the final report. The annual report also includes planet/varga and AL/UL/VL/Maandi/Vighati matrices. Report settings can reduce natal dasha tables to the four primary systems when desired.

## Calculation conventions and limits

The deployed calculator runs Swiss Ephemeris **2.02.01**, compiled to WebAssembly from the archived `swisseph@0.5.4` C sources, with the original DE431 data and fixed-star catalogue. The matching historical Delta-T model runs inside the same library. It computes locally on the device, without an astrology API, JHora bridge or imported personal reference values. Missing ephemeris data is an error, never a silent Moshier substitution.

True positions are the default. Sidereal planet longitudes use the mean equinox and a mean-equinox Spica anchor. Tropical return timing retains nutation. Swiss house cusps replace the approximate Placidus solver in production. Sunrise uses the selected true/apparent position flag as well as the selected limb/refraction definition. Longitude displays retain hundredths of arcseconds.

A committed native-oracle corpus compares fourteen synthetic epochs (years 1 through 9998), public city coordinates, nine bodies/nodes, three ayanamsas, Delta-T and Ascendant. Planetary longitude/latitude tolerance is 0.001 arcsecond. This validates the astronomy engine, not every astrological method. JHora UI comparisons of synthetic Jaipur Vimshottari MD/AD boundaries are checked to 1.5 seconds. The fixture is test data and is never imported into live calculations.

Dasha timing defaults to **true tropical solar years**, with mean 365.24219-day years selectable. MD, AD and deeper boundaries solve the corresponding solar arc from the chart epoch; they are not obtained by linearly dividing elapsed milliseconds. The same clock is used for the declared rasi and other dasha systems. Their seed/order rules still need separate JHora validation.

Strength conventions are declared: compound friendship from the natal chart; Saptavargaja 45/30/22.5/15/7.5/3.75/1.875 virupas; historic mean-motion Cheshta; condensed ahargana year/month lords; the selected sunrise/day-night definition; equal bhava centres. The selectable fixed-year alternative uses a 365.24219-day mean tropical year. Ishta/Kashta use Uchcha and Cheshta bounded to 60. Gulika is the start of Saturn’s eighth; Maandi its midpoint. The weekday portion cycle retains an unruled eighth after Saturn when wrapping; night starts with the fifth weekday lord. Bhava/Hora/Ghatika/Vighati advance 0.25/0.5/1.25/5 degrees per elapsed minute. The solar base is selectable between the Sun at the chart instant (default) and at sunrise. Sunrise is selectable between the geometric solar centre (default) and the apparent upper limb with standard refraction. Day/night, temporal strengths, conditional dashas and upagrahas share this solar context. The displayed Varnada uses the Raman parity convention.

D7 defaults to JHora's (7-1) reverse counting in even signs. D10 defaults to (5-8): forward from the natal sign in odd signs, backward from the fifth sign in even signs. D16 Rev reverses the sixteen divisions in even signs. Traditional forward alternatives remain selectable for all three. These settings apply to natal and annual charts, points mapped into vargas, strengths and exports. D24 defaults to reversed counting in even signs; its traditional forward variant is available. D60 offers counting from the natal sign or Aries, with or without even-sign reversal; the default is Aries with even-sign reversal (RvAr). D2 and D3 default to Uma Shambhu, with Cancer/Leo Hora and Parashari Drekkana selectable. JHora offers further variants for other divisions.

Longitude arudhas (default) reflect the house cusp through its lord, subtracting 90 degrees when the reflected point is 0–30 or 180–210 degrees from the cusp. These physical padas are then mapped into each varga. Optional nodal co-lords use the app’s companion/dignity/modality/degree tie-breaks, without circular Shadbala dependence. Sign-based arudhas with seven classical lords remain selectable. Exact `arudhaLongitudes` imports map into vargas; sign-only `arudhas` overrides govern D1 only.

Rasi dasha seed/strength ties, co-lords, Brahma selection, subperiod order and cycle conventions are explicit in `dashas.js` and the Methods screen. Some schools and programs choose different variants. Narayana uses its complementary second cycle. Its duration adjustment includes the installed JHora recipe's Parashari nodal exaltation/debilitation convention, independently of chart status labels. Chara uses the declared seven-lord Rao variant. Sudarshana’s timeline is the Lagna cycle. Annual dashas default to the annual Moon/Lagna, matching the inspected JHora seed settings. Progressed natal Moon/Muntha remains selectable. Mudda and Varsha Yogini retain the initial nakshatra fraction; complete parent periods extend outside the return interval so AD/PD boundaries preserve elapsed balance. Varsha Narayana compresses years by 120 rather than renormalizing the first cycle, and its second cycle uses 12 minus the first duration. Patyayini uses sorted within-sign longitude differences. The Tajaka aspect/application register lists candidates, rather than certifying every classical yoga condition.

Panchavargiya uses fixed Tajaka friendship camps (Sun/Moon/Mars/Jupiter and Mercury/Venus/Saturn), with own/friend/enemy shares of 1, 1/2 and 1/4. Varshesh uses the twelve-sign day/night Trirashi table; friendly-aspecting candidates precede inimical-aspecting candidates, equal displayed strengths use candidacy count, then a very strong candidate or Dina/ratri fallback. The 30-degree Saham correction tests Lagna against the directed B-to-A longitude arc, including lots with a different additive point. The day/night exceptions are explicit.

The annual regression corpus contains two independent live JHora comparisons: synthetic Jaipur births in 1992 and 2012, returning in 2026 and 2030 (day and night). All 60 D7/D10/D16 planet-and-Lagna signs match. All 14 displayed Panchavargiya scores match. All 72 Sahams match within 2 arcseconds; the largest captured residual is about 1.75 arcseconds. Return timestamps agree with JHora's rounded display within one second. Varshesh selection also has a regression from PVR's published example 120. This does not establish universal JHora parity.

Annual dasha precision remains under audit: the captured Mudda boundaries have residuals up to about 70 seconds (90-second regression bound), and one Patyayini boundary differs by about 4.3 minutes (five-minute bound). The small annual Ascendant residual is amplified by Patyayini longitude-difference weights. Varsha Narayana's captured 2030 order and all twelve first-cycle durations match, including the nodal adjustment and complementary second cycle. Timestamp tolerances are documented rather than hidden by birth-specific offsets. These reference fixtures are test-only; no reference values or imports are used at runtime.

This app does **not claim exact JHora parity**. The Shadbala and rasi-dasha method audit remains open; captured synthetic Shadbala targets are in tests/fixtures/jhora-synthetic.json. Partial imports replace only supplied fields and retain calculations elsewhere. A sign-only override governs sign-based readings without silently changing the separately sourced longitude/nakshatra. Changing birth data preserves old imports as inactive evidence. Annual imports apply only to their matching year. Screenshots are visual evidence; no OCR is claimed.

Sunrise-derived points and complete temporal strengths remain unavailable where sunrise/sunset is absent. Placidus is unavailable near polar latitudes; no whole-sign substitute is labelled KP. Supplied values can complete those cases.

Exports and system pages show calculation/reference data rather than automatic predictions. Dasha methods remain separate and clearly labeled. Generated client summaries, year-by-year predictions, near-term narrative readings and synthesis sections are excluded. Manual practitioner notes remain optional. The compact layout preserves all selected charts, rows and years; there is no silent page-count truncation.

## Dependencies and method references

- [Astronomia](https://github.com/commenthol/astronomia), MIT, 4.3.1; license copied to vendor assets.
- [SIMBAD Spica astrometry](https://simbad.u-strasbg.fr/simbad/sim-basic?Ident=Spica).
- [NASA Horizons](https://ssd.jpl.nasa.gov/horizons/) DE441 apparent geocentric ecliptic solar benchmarks are checked in the regression suite.
- P.V.R. Narasimha Rao: [Tajaka return timing](https://www.vedicastrologer.org/articles/pp_tajaka.pdf), [revised D24](https://www.vedicastrologer.org/articles/pp_transits.pdf), [longitude arudhas and padamsas](https://www.vedicastrologer.org/articles/padamsa_transit.pdf).
- [Astronomy Engine](https://github.com/cosinekitty/astronomy), MIT, 2.1.19; license retained in vendor header.
- [jsPDF](https://github.com/parallax/jsPDF), MIT, 4.2.1.
- [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable), MIT, 5.0.9.
- [Saravali strength formulas](https://saravali.github.io/astrology/bala_sthana.html), [motion-state Cheshta](https://saravali.github.io/astrology/bala_cheshta.html), [upagrahas](https://saravali.github.io/astrology/kalavelas.html) and [Sarvatobhadra geometry](https://saravali.github.io/astrology/sbc.html).
- K.S. Charak, *A Textbook of Varshaphala*, for the stated Mudda birth-star/completed-age seed convention.
- [Jagannatha Hora](https://www.vedicastrologer.org/jh/) is the authoritative imported-chart reference, not a bundled dependency.
- Swiss Ephemeris 2.02.01, GPL-2.0-or-later sources combined under AGPL-3.0-or-later; original notices in vendor/swiss/src. The source ZIP includes C, WASM, data, app source and build tooling.

Public classical lookup data and formulas inform independent JavaScript implementations. Reference downloads and QA artifacts stay in ignored `test-output`, outside the deployed site. All calculation and PDF libraries are bundled locally. Vercel settings are in `vercel.json`.

Bala regression audit: three synthetic Jaipur charts check Ayana, Drik, Nathonnatha, Paksha, Abda, Masa and Hora for all seven planets to 0.01 virupa. The bala sayana reference is fixed at 23 degrees, independently of chart ayanamsa. Luminary Cheshta is used for Ishta/Kashta and excluded from the total. Equal 60-minute horas start at sunrise. Classical mean-motion Cheshta replaces speed bins; residual differences against the captured JHora tables are up to 0.02 virupa. With the corrected D7 variant, Saptavargaja matches all 21 captured values. Drekkana and planetary war conventions are not JHora-verified. No chart-specific offsets or reference values enter live calculations.

The Methods page and every natal/annual report now carry an explicit comparison register. A build generates `dist/verification/jhora-comparison.html` and JSON directly from the current calculation code and saved synthetic fixtures, displaying expected values, actual values, signed differences, recorded precision and regression bounds separately. Known mismatches are intentionally visible; a regression bound does not establish exact agreement. The captured recipe is frozen in `web/verification.js`, independently of app defaults, and results are marked outside scope when a person's settings or source overrides differ. The register does not certify arbitrary birth data. The original captures and the subsequently observed local saved preferences differ; neither is silently substituted for the other.

The analysis ZIP contains only the active person's report: visual HTML, North/South SVG charts, CSV tables, structured JSON, exact birth/calculation inputs, source overrides and verification limits. No credentials, account state, screenshot attachments or other saved people are included. Older saved annual timing choices are preserved; opening a profile no longer silently migrates its chosen zodiac to tropical. This verification workflow reads saved repository fixtures only and does not launch, operate or modify JHora.

Strength corrections: Naisargika uses Raman's published decimal table (art.108), matching all seven captured native values; exact seventh fractions previously changed Mercury, Jupiter and Venus by 0.01 virupa. Harsha uses Venus in house 5, following PVR's Tajaka chapter (printed p.376); the complete seven-planet example 119 is independently reproduced. This is a published-formula check, not a claim of complete native Harsha parity. [Raman source](https://astrojyotish.info/pdf/graha-bhava-balas.pdf), [PVR source](https://www.vedicastrologer.easyhoma.org/articles/vedic_astro_textbook.pdf).

The annual strength view includes Shadbala and Panchavargiya and records the exact return UTC, annual place and annual day/night. Its dedicated CSV includes year and calculation instant on every row. Shadbala, Saptavargaja's 49 raw contributions, Ishta/Kashta, Vimsopaka, Bhava, Harsha and SAV/BAV remain selectable and exported. The Calculation inputs tab records the Sun target and return convention, interval, sunrise, location, recipe, Muntha, Varshesh basis and strength formulas. Multi-year checks exercise three birth dates across four annual years in both return modes; these check recomputation and solar equations, not additional independent JHora matches.

The shared Shadbala detail view presents 24 component/total rows across the seven classical planets, with supplied fields marked and Sun/Moon Cheshta explicitly excluded from the total. This applies to natal and annual charts. The declared Drekkana rule is checked against Raman example 12; it still differs from captured JHora outputs, so no sample-specific subtraction or fitted longitude offset is applied.

The shared Paksha/Drik nature calculation now requires a benefic association before treating Mercury as benefic. The previous unassociated-Mercury default could invert Mercury's Paksha and its aspect contributions to other planets. Its resolved nature and companion list are included in the strength calculation context. Naisargika and this nature correction apply equally to natal and annual charts.

Venus Cheshta now uses the main-text secular correction in Raman art.103: `5 + 0.001*(year - 1900)`. The appendix heading prints `0.0001`, inconsistent with the main formula and example48. The correction matches all three public captured Venus values at displayed precision, and was also checked privately against an additional user reference. The other captured planetary Cheshta residuals are at most 0.02 virupa; complete universal JHora parity is not claimed. Private birth data, screenshots and comparison artifacts remain outside Git, deployment and source downloads.

Bhava bala now follows Raman arts.127–132: human, quadruped, aquatic and insect sign classes (including the half-sign boundaries of Sagittarius and Capricorn), with ten virupas per house from the weak direction. Bhava aspects use the full positive Jupiter and Mercury aspects, including Mercury when malefic for planetary Shadbala; the other five contribute signed quarters. These factors correct the former continuous MC-based direction and unweighted aspect sum. All twelve directional and aspect values agree at displayed precision in a private natal screenshot comparison; some totals retain 0.01-virupa residuals. Equal bhava centres remain the declared house convention.

The corrected user-supplied natal screenshots are evaluated separately from the earlier annual screenshots, which the user identified as 2026 annual data. With matching Spica and traditional divisional settings, the private natal check matches all Sthana/Kala subcomponents, Dig, Drik and Naisargika at displayed precision; Mars Cheshta and Mercury's total retain 0.01-virupa differences. Raman Ishta/Kashta agree at displayed precision. This is a single private natal case, not evidence for all births. Seven-planet Vimsopaka retains half-cent rounding differences; Rahu/Ketu Vimsopaka and the separate Parasara rashmi/phala system remain unimplemented. Neither reference values nor birth-specific corrections are used at runtime.
