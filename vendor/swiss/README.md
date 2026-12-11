# Calculation engine source

Swiss Ephemeris 2.02.01, the release used by JHora 8.
Sources are vendored from the published npm package `swisseph@0.5.4` (August 2015), `deps/swisseph`. Original C files and copyright notices are retained. They are offered under GPL version 2 or later; the combined application uses AGPL-3.0-or-later.

Build: install Emscripten 3.1.74, then run `node scripts/build-swiss.mjs`. Generated WebAssembly and Emscripten JavaScript are committed in `wasm/` for reproducible normal app builds without a C toolchain. No changes to the C calculation routines are required.

Emscripten runtime licence: MIT / University of Illinois/NCSA, https://github.com/emscripten-core/emscripten/blob/3.1.74/LICENSE

The browser never calls the desktop program. The local native comparison uses the separately installed 2.02.01 DLL as an independent test oracle. Ephemeris parity does not certify every dasha, strength or special-point method.
