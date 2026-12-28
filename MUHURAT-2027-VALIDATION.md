# 2027 Vivah validation

The **displayed schedule matches all 739 reference windows on 716 highlighted dates**, across all twelve months in the eight captured cities. It combines the calculated schedule with **two user-approved, labelled offline opening-time references** for London and Kolkata on December 7. No calendar API is used. All dates, window endings and other opening times remain calculated. This verifies the captured city calendars, not every city worldwide.

The application calculator matches **589/589 complete published Vivah windows**, at displayed-minute precision, across all twelve months of 2027 in the six reference cities below. There are no missing or extra dates or windows in this passing scope. The interface uses this calculator for Vivah in every city, including the reference cities; saved tables cannot make the calculation audit pass.

| City | Matching windows | Expected / computed highlighted dates |
| --- | --- | --- |
| New Delhi | 99 / 99 | 96 / 96 |
| Mumbai | 99 / 99 | 96 / 96 |
| Bengaluru | 100 / 100 | 97 / 97 |
| Chennai | 99 / 99 | 96 / 96 |
| New York | 96 / 96 | 92 / 92 |
| Sydney | 96 / 96 | 96 / 96 |

An additional independent capture validates **31/31 windows on 29 dates in London for January–March 2027**. This brings the checked passing coverage to 620 windows, with this additional passing London scope explicitly limited to those three months.

This validates these six full-year calendars and London's first quarter. It does **not** prove exact Drik Panchang agreement for every city worldwide, other years, other Muhurat types, or subsecond instants. Coordinates and timezone must agree when comparing locations. The Muhurat interface remains fixed to 2027.

## Approved offline opening references

| City | Panchang date | Displayed opening | Reference UTC instant |
| --- | --- | --- | --- |
| London | December 7, 2027 | 08:44 GMT | 2027-12-07T08:44:00Z |
| Kolkata | December 7, 2027 | 14:15 IST | 2027-12-07T08:45:00Z |

`web/vivah-schedule-2027.js` applies only these two approved opening values after calculating the schedule. It requires the correct GeoNames city ID, timezone and reference-centre coordinates (within 0.0001 degree), and the existing matching December 7 window. It does not add windows, change closing times or mutate the cached calculations. Nearby/custom coordinates and other cities, years and months retain their calculated values.

Each affected window visibly states **“Offline reference correction: opening time from Drik Panchang 2027.”** The original calculated instant and source URL are retained as provenance. This is an explicit reference adjustment, not a claim to have derived the publisher's numerical method. The raw calculator and displayed schedule have separate audit modes so the reference values cannot make a raw calculation comparison pass.

## Calculated Venus horizon exclusions

`web/vivah-visibility-2027.js` calculates an annual exclusion period from Venus's geometric centre crossings of each location's horizon and the Sun's altitude at those crossings. It uses the existing local Astronomy Engine library, without a network request, API or saved city/date list. Shared morning-loss and evening-reappearance thresholds are **-5.9 and -5.7 degrees**, respectively. These are empirically inferred 2027 publication-compatibility parameters, not an official Drik specification or proof of physical naked-eye visibility.

The predawn loss belongs to the preceding sunrise date. Three Vriddhatva dates before it and three Shishutva dates after the evening reappearance are excluded. Local civil-day boundaries honor the selected timezone and daylight-saving transitions; absent geometric crossings do not fabricate events. Incomplete annual periods retain the existing approximate screen rather than assuming an observed period.

This calculation produces exclusion dates April 21–October 21 for London, July 9–September 6 for Sydney and July 18–September 9 for Kolkata. It removes **44 extra London dates (45 windows)** and **three extra Sydney dates**, without removing a reference date or adding another date in any of the eight captured calendars. Sydney now passes its entire 96-window annual comparison.

The general visibility parameters were checked against the saved Vivah calendars; they do not establish parity for every intermediate planetary Asta timestamp. In New York, for example, the calculated opening exclusion date is one day later than its captured Vriddhatva label, but the intervening dates are already excluded by Chaturmas, so all 96 annual Vivah windows still match. No runtime reference table is used to conceal this distinction. The model remains isolated to 2027 Vivah; other Muhurat types, natal charts and daily Panchang retain their existing calculations.

## New York full-year correction

The full-year reference contains 96 windows on 92 dates. Shared calculated publication rules now restore the following windows; 24+ clocks belong to the named Panchang date and occur after midnight on the following civil date.

| Panchang date | Published local window | Correction |
| --- | --- | --- |
| June 4 | 26:05–29:26 | Opening Naga no longer discards later Bava, the third Karana phase. |
| June 10 | 05:25–05:54 | A later ineligible Nakshatra no longer triggers a whole-day three-Yoga omission of the eligible morning star. |
| July 2 | 26:35–29:25 | Fourth-phase Chatushpada is outside the annual publication's first-three-Karana screen. |

Kinstughna, Shakuni and Naga remain excluded at every instant; relaxing these would introduce an extra June 3 in New York and extra dates in Sydney. Chatushpada alone follows the phase scope also used for Vishti. A sunrise-to-next-sunrise day crossing into Chaturmas is excluded as a whole, removing the extra July 12 in New York. These are inferred publication conventions, not changes to ordinary Panchang or universal classical prescriptions. No city/date timing exceptions were added.

## London overnight-date correction and remaining differences

London's annual calendar allows February 20 at 29:57–31:03 and March 8 at 28:28–30:29 (24+ clocks; both windows occur after midnight). The former whole-day checks discarded these dates because of an earlier Yoga sequence or fixed Karana at sunrise, even though the sunrise Nakshatra was ineligible and a later eligible Nakshatra remained usable after the exclusion ended.

The whole-day checks require an eligible sunrise Nakshatra. The three-Yoga omission additionally requires an eligible Nakshatra at the next sunrise. Other instants retain their Karana/Yoga screening. This is a shared calculated rule, without a city/date timing exception. All 589 six-city reference windows and all 31 London first-quarter windows pass strict displayed-minute comparison, including both overnight endpoints and counts.

Complete independent annual captures cover eight cities, totalling **739 reference windows on 716 dates**. All twelve months were inspected for each new capture, including observed empty months. Every highlighted date and window count matches in this scope. The displayed-schedule audit now passes **739/739**, including exactly two offline opening references. The raw calculation audit remains at **737/739**, with these numerical differences before the approved corrections:

| City | Exact reference windows | Expected / computed dates | Remaining difference |
| --- | --- | --- | --- |
| London | 51 / 52 | 48 / 48 | December 7 starts at 08:45 instead of 08:44. |
| Sydney | 96 / 96 | 96 / 96 | None. |
| Kolkata | 97 / 98 | 95 / 95 | December 7 starts at 14:14 instead of 14:15. |

There are no missing or extra dates or windows in these three captures. The former extra dates coincided with source labels Vriddhatva Shukra or Shukra Tara Asta. They are now excluded by the shared horizon calculation above. Drik Panchang explicitly states that its combustion algorithm depends on observer geography, but its complete internal method has not been established. Default local Swiss Ephemeris heliacal settings did not reproduce the observed intervals and were not installed as a replacement.

London and Kolkata's December 7 differences fall on opposite sides of the same half-minute boundary. Alternative solar-coordinate models, whole-second sunrise rounding and transition search steps did not resolve both while retaining all previously passing boundaries. No minute tolerance or per-city solver choice was introduced into the calculator. The two approved reference corrections are confined to the displayed schedule; the raw failures remain visible in its separate report.

`tests/fixtures/vivah-london-2027-q1.json` retains the independently observed, passing first-quarter regression. Complete London, New York, Sydney and Kolkata captures are saved separately as `tests/fixtures/vivah-<city>-2027.json`. All fixtures are validation inputs, never runtime city tables. The complete London capture agrees with the earlier first-quarter capture. The worldwide report supersedes the earlier partial London investigation.

Named reference cities use the geographic centres printed by these 2027 calendars, keyed by GeoNames ID. The current geocoder returns Delhi at 28.62137, 77.2148, whereas its published calendar uses 28.63576, 77.22445. Aligning the named 2027 city prevents this location-data update from changing minute boundaries. Unidentified/custom locations retain their input, and distant coordinates are not rewritten. This changes neither birthplace search nor natal inputs and is a geographic alignment rather than a city-specific clock adjustment.

## Chennai December 7 correction

The former candidate opened Chennai's December 7 window at 14:14:30.149 IST, displayed as 14:15, versus the published 14:14. Its solar calculation omitted the dynamical-time conversion used by the installed ephemeris. Applying that engine's existing Delta-T model consistently changes the sunrise anchor and consequently the one-second transition bracket. The opening now rounds to **14:14** without a date-specific or city-specific adjustment.

The regression preserves the other near-half-minute differences: July 11 opens at 23:05 in Delhi and 23:04 in Mumbai, Bengaluru and Chennai; December 7 opens at 14:15 in Mumbai and 14:14 in the other three cities. Selecting a different solver for one city, altering reference rows, or accepting a one-minute tolerance is not used.

## Numerical conventions and scope

`web/vivah-astronomy-2027.js` is isolated to 2027 Vivah. It never replaces the installed ephemeris. Natal charts, strengths, divisional charts, annual returns and the ordinary daily Panchang retain their existing astronomy.

The annual-publication compatibility model uses:

- Meeus lunar series and VSOP87 solar positions, with nutation and the printed January 24 Lahiri origin of 24.241876 degrees.
- An empirically inferred publication phase argument of UTC + **138.368 seconds**. This is a compatibility convention, **not** the physical TT-UTC conversion or an official description of Drik Panchang's implementation.
- A one-second upper-bracket transition search. Results round to the nearest minute for display; this does not certify subsecond equality.
- A standard -50 arcminute solar horizon, the installed engine's historical Delta-T convention for solar coordinates, and the publication's inferred local-clock equation-of-time argument. Offsets are computed for each event, including DST and fractional-hour zones, instead of assuming India's offset globally.

These are inferred publication conventions checked against reference output. The publisher's complete internal numerical procedure has not been independently established. No calendar API or runtime Drik retrieval is used. The raw calculator contains no date/city time corrections; the display layer separately applies the two disclosed, user-approved references above.

The annual rules retain duration quarters for Magha/Mula/Revati; the Kinstughna/Shakuni/Naga exclusions; the sunrise Nakshatra and successor scope; the first-two-Yoga/first-three-Karana compatibility scope; and the three-phase good/bad/good Yoga omission, subject to the opening/closing eligibility rules above. These publication conventions explain July 1 and May 8 and are not presented as universal classical rules. Ordinary Panchang angular padas and Yoga names are unchanged.

The source shows Chitra ending at 23:04 in Delhi's July 11 daily Panchang while its annual Vivah calendar opens Swati at 23:05. The audit consistently targets the annual Vivah calendar.

## Verification

```
npm run verify:muhurat
npm run verify:muhurat -- --schedule --reference=tests/fixtures/vivah-london-2027.json --reference=tests/fixtures/vivah-kolkata-2027.json
npm test
npm run check
npm run build
```

The strict audit exercises `muhuratWindows` directly for every month. It compares highlighted dates and pairs every window one-to-one, requiring equality of both displayed endpoints. Missing, extra and duplicate windows fail. Reports are written under `test-output/muhurat-audit-2027`.

Independent Chennai, New York and Sydney fixtures are used only for validation. Existing Delhi, Mumbai and Bengaluru tables supply the other baseline expectations. No reference times were changed to pass this correction.

### Worldwide comparison tooling

Additional captured annual calendars can be checked without adding a runtime lookup table:

```
npm run verify:muhurat -- --reference=path/to/captured-city-2027.json
```

The complete current worldwide comparison is:

```
npm run verify:muhurat -- --reference=tests/fixtures/vivah-london-2027.json --reference=tests/fixtures/vivah-kolkata-2027.json
```

New York and Sydney are already included in the baseline audit. Duplicate additional reference cities are rejected. This raw-calculation command intentionally exits nonzero for the two recorded numerical differences; it must not be reported as passing. Add `--schedule` to check the actual displayed schedule, including the approved offline openings. That mode passes all 739 windows and records exactly two reference adjustments in `test-output/muhurat-world-schedule-audit-2027`; it does not overwrite the raw report.

`scripts/vivah-reference-fixture.mjs` requires all twelve captured months and a source URL matching the fixture's GeoNames city and year. It interprets 24+ clocks as civil times on the following local date, rather than elapsed hours after UTC midnight, so 23/25-hour daylight-saving days and date-line locations remain correct. An ambiguous repeated local clock requires an explicit observed offset, such as `25:30@-04:00`; nonexistent clocks, mismatched offsets, missing months and duplicate reference windows are rejected. Additional-city reports are saved separately as `test-output/muhurat-world-audit-2027`.

The reference parser passed independent DST, fractional-hour timezone, year-boundary and invalid-fixture tests. The original 397-window comparison remains passing; New York and Sydney add 96 passing windows each. The in-app browser allowed all four new complete annual captures. The displayed London and Kolkata schedules now also match all endpoints through the two approved references. Exact worldwide agreement outside these eight captured city calendars remains unverified.

Regression coverage includes the near-half-minute openings, named-city centre alignment, separation from natal/daily astronomy, and independent solar samples in London, New York and Bengaluru. Overseas solar samples check timezone handling, not full-year overseas Vivah parity. Existing tests retain overnight attribution, the 2027-only interface, short-window rules, polar gaps and the other Muhurat options.

## Sources

- [Delhi 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1261481&year=2027)
- [Mumbai 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1275339&year=2027)
- [Bengaluru 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1277333&year=2027)
- [Chennai 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1264527&year=2027)
- [Marriage calculation policy](https://www.drikpanchang.com/shubh-dates/info/choosing-auspicious-marriage-date.html)
- [Marriage Nakshatra exclusions](https://www.drikpanchang.com/panchang/nakshatra/auspicious-marriage-nakshatra.html)
- [Prohibited marriage Yogas](https://www.drikpanchang.com/panchang/yoga/prohibited-marriage-yoga.html)
- [Delhi November 24 sunrise comparison and Show Seconds control](https://www.drikpanchang.com/panchang/sunrise/panchang-sunrise.html?date=24/11/2027&geoname-id=1261481)
- [Delhi July 11 daily Panchang](https://www.drikpanchang.com/panchang/day-panchang.html?date=11/07/2027&geoname-id=1261481)
- [London March 10 sunrise comparison](https://www.drikpanchang.com/panchang/sunrise/panchang-sunrise.html?date=10/03/2027&geoname-id=2643743)
- [London 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=2643743&year=2027)
- [New York 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=5128581&year=2027)
- [Sydney 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=2147714&year=2027)
- [Kolkata 2027 annual Vivah calendar](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1275004&year=2027)
- [Location-dependent Venus combustion method](https://www.drikpanchang.com/planet/asta/shukra-asta-date-time.html?geoname-id=1261481&year=2027)
- [Geometric arcus-visionis calculation background](https://www.chacapp.com/Chac_Site/Methods%20of%20Calculating%20Maya%20Calendar%20Dates.html)
- [New York March 10 sunrise comparison](https://www.drikpanchang.com/panchang/sunrise/panchang-sunrise.html?date=10/03/2027&geoname-id=5128581)
- [NOAA solar calculation details](https://gml.noaa.gov/grad/solcalc/calcdetails.html)
