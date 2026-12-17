# LexGuard project analysis (2026-12-17)

React 18 + Vite 5 + Tailwind SPA. Contract text (PDF via pdfjs, pasted text, or a bundled demo) goes to
Gemini 2.0 Flash in one call. The JSON result renders as a dashboard (vitals, clause cards, courtroom
tabs, consequences, negotiation text, plain-English toggle, optional Google TTS). Hosted on Firebase.
About 3,500 lines of source.

## Verified
- `vitest run`: 20/20 pass (utils only).
- `vite build`: succeeds (2.5 s). Largest chunks: recharts 487 kB, pdfjs 364 kB.
- `npm audit --omit=dev`: 3 vulns (1 critical, 2 high), all via `websocket-driver` (transitive, firebase).
- Not verified: the live Gemini call, PDF parsing, TTS, any UI in a browser. There are no tests for them.

## Defects, most severe first
1. **Uploaded PDFs are analyzed with empty text.** `useAnalysis.js:233` calls
   `analyzeContract(state.rawText, ...)`. That is the stale closure value from before
   `SET_RAW_TEXT`, so it is `''`. Use the local `text` variable. Pasted text works (`analyzeText` uses its argument).
2. **`src/lib/ai.js` and `src/lib/pdfParser.js` are not in git.** `.gitignore:26` has `lib/` (Python template),
   which matches `src/lib/`. Only `utils.js` was force-added. A fresh clone fails to build.
   Fix: change the rule to `/lib/` and `git add` both files.
3. **Likely API error: JSON mode plus Search grounding.** `ai.js:197-202` sets
   `responseMimeType: 'application/json'` together with `tools: [{googleSearch:{}}]`. Gemini 2.0 rejects
   that combination. Drop one of the two and parse the text yourself. Not run against the live API.
4. **pdf.js worker URL looks wrong.** `pdfParser.js:9` points at cdnjs `4.0.379/pdf.worker.min.js`. The installed
   library is ^4.9, and v4 ships the worker as `.mjs`, so the file probably does not exist. Use
   `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)`.
5. **API keys ship in the browser bundle** (`VITE_GEMINI_API_KEY`, `VITE_GOOGLE_TTS_KEY`). Referrer restrictions
   are the only defence. A Cloud Function proxy is the real fix, and the code comments already say so.
6. **Prompt injection.** Contract text is pasted straight into the prompt (`ai.js:67`). A hostile document can
   steer the "risk score". Delimit it and say it is untrusted.
7. **Model output is not validated.** `JSON.parse` is followed by `analysis.legalSources = ...` with no schema
   check. A missing `courtroom` crashes `ClauseCard` (`courtroom.prosecution`). Add a validator or zod-style guard.
8. **Faked progress.** The 7 stages are one call, and `stageProgression` is a timer (~12 s). Slow responses
   leave the UI stuck on stage 7. A quick one is delayed by `Promise.all`.
9. **Smaller issues**
   - `maxOutputTokens: 8192` may truncate a 7+ clause JSON.
   - The `gemini-2.0-flash` model is old.
   - The regex fallback `/\{[\s\S]*\}/` is greedy.
   - Uploaded files get no `UPLOADING` error recovery.
   - The upload tab says "PDF, DOC, and plain text" but only PDF is accepted.
   - The drop handler silently ignores non-PDFs.
   - `ErrorScreen` is a stub.
   - `App.jsx` has unused imports (`useCallback`, `lazy`, `Suspense`, `useReducer`, `analyzeContract`).
   - The `demo` case in `App.jsx` is unreachable.
   - The `vendor` manualChunk is 0.06 kB (the react chunking does not work).
   - `SET_STATE` is unused.

## Docs and repo hygiene
- README describes files that do not exist (`Courtroom.jsx`, `services/gemini.js`, `tts.js`,
  `useContractAnalysis.js`) and an `npm run lint` script that is not defined. There is no ESLint config.
  It also claims "zero errors" and "zero manual coding".
- `.env` (real keys, gitignored) is present locally. `.env.example` lists only the Gemini key, so the TTS and
  Firebase variables are undocumented. Rotate the keys if they were ever shared.
- `docs/*.docx` and `test/*` fixtures are tracked. `test/` fixtures are unused by any test.
- `vitest` uses the node environment, so React components cannot be tested without adding jsdom.
- Docker: `compose.dev.yaml` and `AGENTS.md` are untracked. Remember to run the mirror sync script.

## Priority fixes
1. Fix #1 and #2 (both break the core upload path or the build for any other clone).
2. Verify #3 and #4 against the live API.
3. Add output validation (#7) and tests for `useAnalysis` and `ai.js` (mock the SDK).
4. Move the keys behind a Cloud Function.
5. Bring the README into line with the code, add ESLint, and run `npm audit fix`.
