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
- Numerically solved Placidus KP cusps with star/sub-lords, using the stated approximate KP ayanamsa.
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

The numerical solver defaults to the natal Sun’s exact tropical return. Sidereal return timing remains selectable; both methods display sidereal charts. Older reports migrate to this tropical timing default once (recipe version 2), and a subsequent explicit choice is retained. The optional verified UTC return is stored per year and also used at the end of the preceding year’s dasha interval. Annual location is independently selectable. Each year calculates a fresh chart with all 18 vargas, planets, strengths, SAV/BAVs, KP cusps, special lagnas, upagrahas, arudhas and maraka indicators. It includes Muntha/Munthesh, five Varshesh candidates, 36 Sahams, Tajaka aspect/application candidates, four annual dasha calendars and an 81-cell annual Sarvatobhadra Chakra with Abhijit, signs, Romanized syllables, tithi classes and weekdays. Vedha geometry is supplied for final timing only.

Download one annual year as PDF/HTML/JSON, individual annual chart/chakra SVGs, or combine selected annual years with all selected natal widgets in the final report. The annual report also includes planet/varga and AL/UL/VL/Maandi/Vighati matrices. Report settings can reduce natal dasha tables to the four primary systems when desired.

## Calculation conventions and limits

The formulas and constants are implemented in local JavaScript; values update with the entered birth data. Astronomia 4.3.1 supplies full VSOP87 apparent solar longitude and its tabulated/predicted Delta-T model; the same Delta-T model is configured in Astronomy Engine 2.1.19 for the other geocentric positions. The default Spica anchor uses SIMBAD J2000 coordinates/proper motion and the true ecliptic of date. This is explicitly different from JHora’s True Lahiri reference-plane convention. Approximate polynomial Lahiri and KP remain selectable. True nodes are the ascending/descending intersection of the osculating lunar orbit with the ecliptic of date, derived from the Moon position/velocity; their motion can turn direct. Mean nodes remain selectable. Birth entry supports 1900–2100; annual years are broader, with lower ephemeris/ayanamsa confidence far from the modern period. A small solver residual measures convergence within this model, not external astronomical accuracy.

Strength conventions are declared: compound friendship within each varga; Saptavargaja 45/30/22.5/15/7.5/3.75/1.875 virupas; motion-state Cheshta; civil year/month lords; the selected sunrise/day-night definition; equal bhava centres. Fixed-year dasha durations use a 365.24219-day mean tropical year. Ishta/Kashta use Uchcha and Cheshta bounded to 60. Gulika is the start of Saturn’s eighth; Maandi its midpoint. Seven weekday lords wrap through the first seven eighths, with the last unruled; night starts with the fifth weekday lord. Bhava/Hora/Ghatika/Vighati advance 0.25/0.5/1.25/5 degrees per elapsed minute. The solar base is selectable between the Sun at the chart instant (default) and at sunrise. Sunrise is selectable between the geometric solar centre (default) and the apparent upper limb with standard refraction. Day/night, temporal strengths, conditional dashas and upagrahas share this solar context. The displayed Varnada uses the Raman parity convention.

D24 defaults to reversed counting in even signs; its traditional forward variant is available. D60 offers counting from the natal sign or Aries, with or without even-sign reversal; the default is Aries with even-sign reversal (RvAr). Other vargas retain their stated standard formulas. JHora offers further variants for other divisions.

Longitude arudhas (default) reflect the house cusp through its lord, subtracting 90 degrees when the reflected point is 0–30 or 180–210 degrees from the cusp. These physical padas are then mapped into each varga. Optional nodal co-lords use the app’s companion/dignity/modality/degree tie-breaks, without circular Shadbala dependence. Sign-based arudhas with seven classical lords remain selectable. Exact `arudhaLongitudes` imports map into vargas; sign-only `arudhas` overrides govern D1 only.

Rasi dasha seed/strength ties, co-lords, Brahma selection, subperiod order and cycle conventions are explicit in `dashas.js` and the Methods screen. Some schools and programs choose different variants. Narayana uses its complementary second cycle. Chara uses the declared seven-lord Rao variant. Sudarshana’s timeline is the Lagna cycle. Mudda uses birth nakshatra + completed years − 2 with remainder 1 = Sun; full weights are proportionally scaled to the actual return interval. Varsha Yogini uses the birth nakshatra progressed by completed age. Patyayini uses sorted within-sign longitude differences. The Tajaka aspect/application register lists candidates, rather than certifying every classical yoga condition.

This app does **not claim exact JHora parity**. JHora/practitioner values remain final. Partial imports replace only supplied fields and retain calculations elsewhere. A sign-only override governs sign-based readings without silently changing the separately sourced longitude/nakshatra. Changing birth data preserves old imports as inactive evidence. Annual imports apply only to their matching year. Screenshots are visual evidence; no OCR is claimed.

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
- [Swiss Ephemeris documentation](https://www.astro.com/swisseph/swephprg.htm) is a method reference only; Swiss Ephemeris is not bundled.

Public classical lookup data and formulas inform independent JavaScript implementations. Reference downloads and QA artifacts stay in ignored `test-output`, outside the deployed site. All calculation and PDF libraries are bundled locally. Vercel settings are in `vercel.json`.
