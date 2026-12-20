# PLAN_question-sets — rs7-bridgequiz-native

## Title
Phase 2 — question sets: download question sets into the app, so one app can serve different
audiences

## Plan

### Agreed design (2026-12-18; delivery and quiz rules amended by rs7-bridgeschool, same day)
- **Delivery:** the sets are static files in **Cloudflare R2** (the same bucket as
  rs7-bridgeschool-native's videos), uploaded by hand. Publishing a change means replacing a file
  in R2, with no commit or deploy. The app has a **"Get more"** list that reads the list file
  there; each row has a **Download** button. No file picker and no "Open with".
- **Many sets** stored on the phone; the user chooses the active one, and can delete downloaded
  ones.
- **The bundled set stays** as a built-in set that can't be deleted, so a fresh install works
  offline. The built-in set is **International**.
- **Quizzes are derived from the file** (replaces "quiz order = trf_reference order"; `RFID_ORDER`
  leaves the app):
  - Walk `tsb_subject` in file order. That is the quiz order.
  - A subject whose questions have `qq_rfid` values found in `trf_reference` gives one quiz per
    reference, in `trf_reference` order, titled `rf_desc` (all of International).
  - A subject whose questions all have `qq_rfid` = 0 is one quiz with all its questions, in
    `qq_seq` order, titled `sb_title` (all NZB sets; their `trf_reference` is `[]`).
  - A subject is never a mix of the two (the export refuses it).
- **Checking a file: hand-written runtime check** (no `zod`), with a clear error message and
  never a crash.
- No older-file warning: a download with the same `exp_title` simply replaces the stored set.
- The network is used **only** when the user opens "Get more" or taps Download, and that applies
  to store builds too. The update banner stays GitHub-APK-only (`STORE_BUILD`).
- Unchanged: no database, no login, results never stored, question order never shuffled, answers
  always shuffled. (The 50-question cap is removed — D10.)

### Decisions
- [x] **D1 — limits** (2026-12-18): `QUESTIONSET_MAXBYTES` = 3 MB (largest set, International,
  is 298 KB). No limit on the number of sets.
- [x] **D2 — v3 file uses table naming** (2026-12-18, amended): a single-object `texp_set`
  holding `exp_version` (= 3, the **format** version, the same in every file), `exp_title`,
  `sb_level` (**array of strings**, e.g. `["Intermediate", "Advanced"]`; replaces
  `exp_audience`, shown joined with ", ") and `exp_exported_at` (the only way to tell two copies of
  the same set apart). Keys: `texp_set`, `tsb_subject`, `trf_reference`, `tqq_questions`, with
  their columns unchanged.
- [x] **D3 — sets** (amended): International, NZB Beginners, NZB Improvers, NZB Intermediate.
  There is no NZB Advanced.
- [x] **D4 — storage:** `expo-file-system` only. Each set is one JSON file in the app's document
  folder, and the active set id is kept in `rs7_bq_settings.json` there.
- [x] **D5 — packages:** `expo-file-system` only — installed 2026-12-18.
- [x] **D6 — list file** (amended): `rs7-bridgeschool-sets.json`, a `texp_set` **array**, one row
  per set: the set file's own `texp_set` row plus `exp_filename`. Set file names are **always
  taken from `exp_filename`, never hard-coded** (today:
  `rs7-bridgeschool-international.json`, `-nzb-beginners`, `-nzb-improvers`,
  `-nzb-intermediate`).
- [x] **D7 — constants** (amended): `QUESTIONSET_BASE_URL` =
  `https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets/`,
  `QUESTIONSET_LIST_FILENAME` = `rs7-bridgeschool-sets.json`,
  `QUESTIONSET_FETCH_TIMEOUT_MS` = 15000. r2.dev is rate-limited; a custom domain comes before
  production and only `QUESTIONSET_BASE_URL` changes.
- [x] **D8 — "Get more" row status** (2026-12-18): "Downloaded" when the phone holds that
  `exp_title` with the same `exp_exported_at`, "Update available" when the date differs,
  otherwise just "Download".
- [x] **D9 — quiz identity and route** (agreed 2026-12-18): a quiz is identified by the pair
  (`sb_sbid`, `rf_rfid`), with `rf_rfid` = 0 meaning "the whole subject" (the same meaning as
  `qq_rfid` = 0). Route `/quiz/[sb_sbid]/[rf_rfid]`, replacing `/quiz/[rf_rfid]`.
- [x] **D10 — no question cap** (agreed 2026-12-18): every question of a quiz is shown (e.g.
  Multi Landy's 84). `QUIZ_MAXQUESTIONS` is removed from `src/constants.ts` and its use in
  `quizData.ts`.

### Part A — rs7-bridgeschool (user, from a session opened in rs7-bridgeschool)
- [x] A1. Quiz Export writes v3 (done 2026-12-18).
- [x] A2. One file per set plus the list file (done).
- [x] A3. Stale R2 wording fixed (done).
- [x] A4. Replaced by the R2 upload, which is done. Confirmed 2026-12-18: the list file answers
  200 at `QUESTIONSET_BASE_URL` + `rs7-bridgeschool-sets.json`. The 4 local exports check out:
  v3 keys, every `qq_rfid` is 0 or in `trf_reference`, and no subject mixes the two.
- [x] A5. Copy `rs7-bridgeschool-international.json` (from rs7-bridgeschool's
  `exported_data/quizsets/`) into this app's `src/data/quiz.json` — done by Claude as part of
  Part B.
- [x] A6. Dropped (no web page now that the files aren't on Vercel).

### Part B — this app
- [x] B1. Install `expo-file-system` (user, 2026-12-18).
- [x] B2. `src/types.ts`: `QuizData` becomes v3 (D2). Add `table_Set` (`texp_set`), the list row
  type (`table_Set` + `exp_filename`), and a derived quiz type (`sb_sbid`, `rf_rfid`, title,
  questions).
- [x] B3. New `src/questionSetCheck.ts`: a hand-written runtime check of the v3 shape. It covers
  types of every field, `qq_ans` non-empty, every `qq_rfid` is 0 or in `trf_reference`
  (`trf_reference` may be empty), size ≤ `QUESTIONSET_MAXBYTES`, and `exp_version` = 3 (checked
  first, for a clear message). It returns the data or a readable error.
- [x] B4. New `src/questionSetStore.ts`: list stored sets, save a downloaded set (check it first;
  the same `exp_title` replaces the stored copy), delete, get/set the active set. The built-in set
  always exists, and it is the fallback if the active file is missing or bad.
- [x] B5. New `src/questionSetRemote.ts`: fetch the list file and a set file (by its
  `exp_filename`) from `QUESTIONSET_BASE_URL`, with `QUESTIONSET_FETCH_TIMEOUT_MS`. Offline or
  any failure gives a readable message and never a crash.
- [x] B6. `src/quizData.ts`: read the **active set** and derive its quizzes with the rule above
  (count quizzes that way, never by `trf_reference` rows). Remove `RFID_ORDER` and
  `QUIZ_MAXQUESTIONS` (D10) and update the constants header.
- [x] B7. Active-set state for the screens (a small React context in `_layout.tsx`), so a change
  of set refreshes the home screen.
- [x] B8. Home screen: a header with the active set's title, one row per derived quiz, and a link
  to "Question sets". Quiz screen moves to the D9 route.
- [x] B9. New screen `src/app/sets.tsx` ("Question sets"): stored sets (built-in + downloaded)
  with title, `sb_level` joined with ", ", number of quizzes (derived) and questions, and
  `exp_exported_at`; Use / Delete (confirm); a **Get more** section listing the list file's rows
  with Download (and the D8 status).
- [x] B10. Check for a shared component (set rows versus `ReferenceRow`, the two lists on the
  sets screen) before writing new rows, and propose one if the same shape repeats.
- [x] B11. Privacy policy (`docs/store/privacy-policy.md`): the app connects to the internet
  only when you ask it to download question sets, from Cloudflare R2
  (pub-13d8924a0e08436b9490bcbee03bb453.r2.dev). No personal data is sent or collected, and
  downloaded sets stay on the phone. Play data-safety form: still "no data collected" (user
  checks it in Play Console).
- [x] B12. Update `.claude/CLAUDE.md` (architecture: question sets, v3 contract, R2 download
  location, quiz derivation, RFID_ORDER gone, store builds now make a network call when the user
  asks).
- [x] B13. `npx tsc --noEmit` clean. **Prettier not run:** it isn't installed in this project or
  globally (installing it needs approval). New code follows the existing style (single quotes,
  no semicolons, lines ≤ 120).
- [x] B14a. Bump app.json `expo.version` 1.0.0 → 1.1.0.
- [ ] B14b. (Release moved to CLAUDE.md outstanding items 2026-12-20.) `#commit` (user's call), then the user runs:
  npm run release:android
- [ ] B15. (Moved to CLAUDE.md outstanding items 2026-12-20.) Raised during `#code`, not yet agreed: `docs/store/play-listing.md` still says "Free,
  offline" / "Works offline — all questions are built in" / "The store build makes no network
  request". These need new wording (and the Play Console listing + data-safety answer checked)
  now that sets can be downloaded.
- [x] B16. Rename `ReferenceRow` → `QuizRow` (component and file; agreed 2026-12-19), since a
  row is now any quiz, including a whole subject.
- [x] B17. Test build that installs alongside the real app (agreed 2026-12-19): package
  `com.richardstuart007.rs7bridgequiznative.test`, name "rs7 Bridge Quiz (test)", scheme
  `rs7bridgequiznative-test`, eas.json profile `test` (APK, never released), no update banner.
  `app.config.ts` applies the test values on top of app.json; app.json unchanged. npm script
  `build:android:test`.
- [x] B18. Raised during testing, agreed 2026-12-19: show the percentage correct on the same
  line as "Question x of y" on the quiz screen, so someone who abandons a quiz has seen their
  running score. Right answers out of questions answered so far; nothing shown before the first
  answer; count on the left, "75% correct" on the right; whole-number rounding. The end-of-quiz
  score also shows it: "7 out of 10 correct (70%)".
- [x] B19. Raised during testing (2026-12-19): 76 of International's 189 `qq_help` texts
  contain HTML (`<span style="font-weight: bold; color: green; text-decoration: underline;">
  heading</span>`, all sb_sbid 96, qq_qqid 1043–1155; 1093 and 1094 have a second bold-italic
  span; `<span>` is the only tag; the NZB sets have no help). The app's Help box and the web
  quiz's MyHelp show the raw tags. **Agreed: clean the data in rs7-bridgeschool** (strip
  `<span …>`/`</span>`, keep the text). The app needs no code change.
  - [x] B19a. rs7-bridgeschool session (instructions handed over 2026-12-19): check the whole
    table, back up, preview, UPDATE (user runs it in pgAdmin4), check the web quiz, re-export
    all four sets and upload to R2.
  - [x] B19b. Then copy the new `rs7-bridgeschool-international.json` over `src/data/quiz.json`
    here, and check it holds no `<span`.
- [x] B20. **Dropped 2026-12-19:** the user found the current behaviour (help box shown as soon
  as a question is answered) fine, and tests it as it is. No code change. Was proposed: help text
  only on request: a Help button beside Next (only when the question has help); tapping it
  opens the help box in the page and the label becomes "Hide help"; closed again on each new
  question and on Try again.
- [x] B21. Raised during testing (2026-12-19), **agreed by `#code` 2026-12-19** (as below; rows:
  one shared row component, see Changes): the home list is flat, so
  related quizzes (2/1 lessons, Lebensohl parts) don't read as a group. **User's design:** the
  home screen lists every subject (`sb_title`, quiz and question counts, file order); tapping
  one opens a new subject screen `/subject/[sb_sbid]` (title = `sb_title`) listing its
  references (`rf_desc`, question count, `trf_reference` order) **even when there is only one**;
  tapping a reference opens the quiz (route unchanged). No export change needed: the current
  data holds all of it. Proposed for a subject with no references (all NZB lessons): its
  subject screen shows one row titled `sb_title` (the whole-subject quiz), so every subject
  behaves the same. Replaces the earlier headings idea (and the collapsible alternative).
  The app keeps accepting `qq_rfid` = 0 even after B21a, so older sets and any subject without
  a reference still work.
  - [x] B21a. rs7-bridgeschool session (instructions handed over 2026-12-19): give every subject
    at least one reference (the real one, or a dummy; that session decides with the user), check
    that a reference with no link doesn't show as broken on the web or in
    rs7-bridgeschool-native, set the questions' `qq_rfid` and `rf_cntquestions`, re-export and
    upload. No contract change.
- [x] B22. Raised during testing (2026-12-19), **agreed by `#code` 2026-12-19** (app part done;
  the data shortening is the user's, in rs7-bridgeschool): quiz names wrap onto two
  lines on the home list (longest: "Lesson 2 Major Suit Fits, Control Bidding, Serious 3NT", 54
  characters). Proposed: the user shortens long `rf_desc` values in rs7-bridgeschool (dropping
  the subject prefix, e.g. "Lebensohl: ", which the B21 heading now shows), and the app shows
  the name on one line, ending in "…" if it still doesn't fit.
- [x] B23. Raised during testing (2026-12-19), **agreed by `#code` 2026-12-20** (shared `ScreenScroll`; the optional button move not done): on the Question sets screen
  "Show available sets" sits behind the Samsung navigation buttons and can't be pressed.
  Cause: Android draws edge to edge, and every screen's ScrollView has only 16 bottom padding.
  The same affects any long page (e.g. Next under long help). Proposed: a shared
  `ScreenScroll` component (ScrollView + padding 16 + the bottom safe-area inset from
  `react-native-safe-area-context`, already installed) used by all five screens (home,
  subject, quiz, sets, update). Optional extra, not recommended: move "Show available sets" to
  the top of Get more.
- [ ] B24. (Moved to CLAUDE.md outstanding items 2026-12-20.) Raised during testing (2026-12-19): NZB Improvers has only lessons 01–03 (37
  questions, same in the 2026-12-18 export). The user thinks more lessons' questions were added
  and have gone. An rs7-bridgeschool data question: questions missing, subjects outside the
  export's `sb_level` grouping, or subjects with no questions. The user is checking it in a
  rs7-bridgeschool session (local DB), with a per-reference question-count query given in chat.
  2026-12-20 export: still 3 subjects / 37 questions; rs7-bridgeschool's plan says the NZB
  subjects with no questions were deleted on local.
- [x] B25. Raised 2026-12-20 (rs7-bridgeschool `docs/CONSUMABLES.md`), **agreed by `#code` 2026-12-20**: the export
  no longer checks data, so the app must cope. Today a question with `qq_ans` null/empty, or a
  `qq_rfid` not in `trf_reference`, makes the checker reject the whole set; a `qq_rfid` of
  another subject silently drops the question. Proposed: the checker accepts both; questions
  with no answers are skipped when quizzes are built; a question whose reference is missing or
  belongs to another subject is treated as `qq_rfid` 0 (whole-subject quiz, `sb_title`). The
  2026-12-20 export (same on R2) passes today's checks: all 4 sets ok, Notes references (no
  questions) make no quiz, the new `rf_type`/`rf_pubtype`/`rf_link`/`wh_title` are ignored.
  rs7-bridgeschool's answer (2026-12-20): on local all cases are 0 today. A question with no
  answers can still be created in normal use, so it must be skipped. A `qq_rfid` not in
  `trf_reference` or of another subject can't be created any more, so fix it as a safeguard. No
  author, duplicate answers, an empty set (only if all its subjects are moved or deleted) and
  odd bids or hands are already handled.
- [ ] B26. (Moved to CLAUDE.md outstanding items 2026-12-20.) Idea, not proposed for now (2026-12-20): present a subject as a lesson per
  CONSUMABLES: `Learn` references, then the quiz, then `Solution` references after it, opened via
  `rf_link` (`youtube` may be an .mp4; `pdf`/`webdoc` documents). Needs design: how to open them.
- [x] B27. Raised 2026-12-20, **agreed by `#code` 2026-12-20** (author headings): add the **author** (user corrected: not
  owner): order set → author → subject → reference → the quiz's questions (questions unchanged:
  export order, "Question x of y"). Author = `trf_reference.wh_title` (new export field, per
  reference). Today each subject's references share one author: International = Pete Hollands
  (6 subjects), Gavin Wolpert (2), Andrew Robson (1), Mark Hugger (1); every NZB set = NZ Bridge.
  Proposed: home groups subjects under author headings (authors A–Z, subjects in export order);
  a subject's author = its first reference's author; null → "Unknown author", last; no extra tap.
  Needs `wh_title` (optional) in `table_Reference`, and the built-in `quiz.json` refreshed to
  the 2026-12-20 export. Alternative: author as its own screen level (extra tap; NZB sets would
  show a one-row "NZ Bridge" screen).
- [x] B28. Raised during testing (2026-12-20): pressing **Use** on the Question sets screen should
  go straight back to the subject list (home), with no Back press. Proposed: in `sets.tsx`, after
  `chooseSet` finishes, `router.back()` (sets is opened from home, so back = home; avoids stacking
  a second home screen). **Download stays on the sets screen** (user, 2026-12-20: several sets may
  be downloaded at a time without selecting any one). Open: a download today also makes the set
  active (`handleDownload` calls `chooseSet`) — proposed to stop that, so only Use changes the set.
- [x] B29. Raised during testing (2026-12-20), **agreed by `#code` 2026-12-20, bands 80/50**:
  make the score page (`QuizSummary.tsx`) prettier.
  User's ideas: "2/3" instead of "2 out of 3"; the percentage on its own line in a different colour
  (red?); the title on a background. Proposed: title as a banner (white text on `QUIZ_COLOR`,
  rounded); "2/3" large (~48), percentage below (~32) coloured by score, small "correct" label.
  Open: colour by bands (proposed ≥80 green, 50–79 amber, <50 red — cut-offs as named constants)
  or one fixed colour.
- [x] B30. Raised during testing (2026-12-20), **done by `#code` 2026-12-20**: store each quiz's **last result** on the phone so
  it's visible which quizzes have been run. Reverses the decision "Results never stored" (to
  update in `.claude/CLAUDE.md` once agreed). **The result belongs to the reference; a subject
  only aggregates its references' results** (user, 2026-12-20). Proposed: key = `rf_rfid` (a DB
  identity, unique across sets). The rare whole-subject quiz (rf_rfid 0, only from bad data)
  is not stored (proposed). One JSON file in the document folder (`rs7_bq_results.json`, like
  `rs7_bq_settings.json`) holding { correctCount, answeredCount, total, date } per rf_rfid.
  **Agreed 2026-12-20:** (1) saved even part-way — proposed: written after every answer, so the
  first answer of a new run replaces the previous result; (2) subject screen quiz row shows the
  result before the question count, same line, e.g. "28/34 (82%) · 34 questions", part-way
  "5/8 (63%) · 34 questions" (correct/answered; % in the B29 band colour — proposed); home
  subject row aggregates as "2/4 done" (a quiz counts as done once it has any result —
  proposed); (3) results are never cleared (no clear button). Also update `.claude/CLAUDE.md`
  ("Results never stored" decision) and `docs/store/privacy-policy.md` line 14 ("kept only in
  the phone's memory … ") → last result per quiz saved on the phone only, never sent. Play Data
  safety stays "No" (data kept only on the device isn't "collected").
- [x] B31. Raised 2026-12-20, **done by `#code` 2026-12-20**: colourful restyle of the question page (user's design brief, pasted
  in chat 2026-12-20). Header royal blue `#0755E8`, white title/back arrow. Background aqua →
  turquoise (`#70DDF5`, `#35C5EF`, `#079FE5`) with curved waves near the bottom. "Question x of
  y" bold navy `#172554`. Bidding: a colour per seat — North `#9BEA72`, East `#79C9F5`, South
  `#FFB347`, West `#C59AF5`; rounded, subtle white border, navy text, bold seat names. Hands: a
  pastel panel per suit — S `#B9F28C`, H `#FF9DBB`, D `#FFC078`, C `#C9A4F5`; large suit
  symbols in traditional colours (S/C black, H/D red); bold dark card values. Question panel
  pink `#F48BCB`, heading `#C2185B`, rounded. Answer buttons: four colours `#82E65A`,
  `#55BDF2`, `#FF9F43`, `#B77AEB`; rounded, thicker coloured border, bold large navy text,
  same height, subtle shadow. Same on every question. Open questions: see chat 2026-12-20
  (button colour by position; feedback after answering; gradient/waves package; header and
  background app-wide or quiz only; four-square menu icon; score/feedback panels).
  User 2026-12-20: "Help could be a lightbulb" (replacing the four-square icon?) — what it does
  is open (B20's Help button was dropped). Asked whether it belongs in shared: rs7-shared is
  web/Next.js only and not used by the Expo apps, so it would be a local component here.
  **Agreed 2026-12-20:** the help panel's heading becomes "💡 Help" (`QuizFeedback.tsx`,
  helpHeading); help behaviour unchanged; no header icon (so no four-square menu icon either).
  **Open questions settled by Claude's recommendations (user 2026-12-20: "make a guess … i will
  review on testing"):**
  - Answer colours by **display position** (1st green, 2nd blue, 3rd orange, 4th purple), so a
    colour never gives the answer away.
  - After answering: correct = dark green fill `#15803d`, white text, "✓ "; wrong pick = dark
    red fill `#b91c1c`, white text, "✗ "; the others faded (opacity 0.45).
  - Background: install `expo-linear-gradient` + `react-native-svg` (`npx expo install`, approval
    via safe-install) for a real aqua→turquoise gradient and SVG waves at the bottom.
  - Blue header and aqua background on **every screen** (home, subject, quiz, sets, update),
    via Stack `screenOptions` and `ScreenScroll`.
  - Feedback panel restyled to match (white-ish panel, rounded, navy text); score banner →
    header blue `#0755E8` (was QUIZ_COLOR).
  - Hearts panel paler pink `#FFC2D6` (not `#FF9DBB`) so red hearts stay readable.
  - The palette goes in `src/constants.ts` (the project's one constants file), as several
    components use it.
  - [x] B31a. Install packages (safe-install).
  - [x] B31b. Palette constants; header (`_layout.tsx` screenOptions); background + waves
    (`ScreenScroll` or a new `ScreenBackground`); question heading; bidding; hands; question
    panel; answer buttons; feedback (💡 Help); score banner.
- [x] B32. Raised mid-`#code` 2026-12-20 (user: "Do a whole re-design of all the colours and look
  for the whole app so it is consistent, professional … use the redesign of the questions page
  as a basis"): a colour per list level so the user knows which list they're on; the author
  must stand out as a title; the quiz set needs a background and must stand out. Claude's
  choices, for review on testing: question sets **purple** `#6D28D9`, subjects **green**
  `#15803D`, quizzes **orange** `#C2410C` (`LEVEL_COLORS`; the answer-button palette, darkened
  for white text); home's set header = purple banner with a white "Change ›" pill; author and
  section titles = `SectionHeading` (navy band, aqua left accent); question-set cards purple,
  the active one with a gold border; main buttons header blue (`ACTION_COLOR`), secondary navy;
  help/score/update panels white (`PANEL_COLOR`); `QUIZ_COLOR` removed.
- [x] B33. **Done by `#code` 2026-12-20; open points went with Claude's proposals (Home; ✓/✗
  kept), for review on testing.** Raised 2026-12-20 (user's updated design brief "Tricky Leads 2, App Design and Colour
  Specifications"; its reference photograph did not come through): keep the layout, wording and
  bidding information. Changes from what's built:
  - Seat colours → North `#A8E68A`, East `#8BD3F5`, South `#FFC16B`, West `#C7A5F2`.
  - Suit panel colours → S `#C6EBA6`, H `#FFB2C8`, D `#FFD09A`, C `#D2B8F3` (hearts as given,
    pale enough for red ♥).
  - White four-square menu icon on the right of the top bar — open: what it does (proposed:
    Home, jumps back to the subject list from any screen).
  - More space between answer buttons (proposed: gap 12 → 16).
  - To confirm: keep the ✓/✗ marks and "✓ Correct" banner after answering, or drop them
    ("do not change the wording").
- [x] B34. Done by `#code` 2026-12-20. Raised during PC (web) testing 2026-12-20: **revert the bidding and hands to the
  original look** (user chose "Original look"): `QuizBidding.tsx` and `QuizHands.tsx` back to
  their pre-B31 code (one table each on the light green panel `#f0fdf4` / border `#86efac`;
  bidding = seat header row + a row per round; hands = ♠♥♦♣ header + a row per seat; plain
  text weights). `SuitSymbol.tsx` back too (no `size` prop, not bold). Then `SEAT_COLORS` and
  `SUIT_PANEL_COLORS` are unused → removed from `constants.ts`. Everything else of B31–B33
  stays.
- [x] B35. Done by `#code` 2026-12-20. Raised during PC testing 2026-12-20: **the question (text + answer buttons) back to
  the original style** — user: "Let us change one thing at a time." Proposed: `QuizChoices.tsx`
  restored to its committed (pre-B31) version (light green panel, red bold question text, white
  answer buttons; answered = solid green / red, others grey). Then `QUESTION_PANEL_COLOR`,
  `QUESTION_TEXT_COLOR`, `ANSWER_COLORS`, `ANSWER_BORDER_COLORS` are unused → removed
  (`ANSWER_CORRECT/WRONG_COLOR` stay: the feedback banner uses them). Not touched: the
  progress line, feedback (✓ Correct banner, 💡 Help), score card.
- [x] B37. Done by `#code` 2026-12-20. Raised during PC testing 2026-12-20: "instead of correct and wrong, make it correct
  and incorrect". The only place "Wrong" shows is the feedback banner under the answers
  (`QuizFeedback.tsx`): "✗ Wrong — the answer is 3NT" → "✗ Incorrect — the answer is 3NT";
  "✓ Correct" unchanged. Header comment updated to match.
- [x] B36. The user's design arrived (image `Downloads/IMG_1166.jpeg` + brief; the HTML file it
  mentions was not found in Downloads) → B38.
- [x] B38. Done by `#code` 2026-12-20. **Question page restyled to the user's green/cream design** (quiz page only, first;
  other screens keep their look until a later step). From the brief: background `#F4F1EA`;
  cards `#FBF9F4`, border `#D3CCBA`; header and accents `#1F4D3A`; highlight `#E3EDE6`; text
  `#1E2420`; muted labels `#4F5851`; red suits `#A3392C`. Source Serif 4 (title, bids, cards),
  Source Sans 3 (labels), fallback Georgia / system sans. Cards and bids 26, labels 18, answer
  buttons 62 high, back tap area at least 56. Plain-text suit symbols. Accessibility labels.
  Layout: green header (back arrow, centred title); "Question 1 of 3" + segmented bar; bidding
  card (the "?" in a circle); hand card (suit symbols above the cards); question card (heading,
  white answer buttons with a radio circle). Already data-driven from the set files.
  - Proposed, where real questions differ from the sample: segments up to 10 questions, else
    one continuous bar (quizzes run to 84); the running "75% correct" stays, after "Question x
    of y"; heading "Your hand (South)" when that seat holds the "?", else "North's hand"; two
    hands (9 Improvers questions) = one block each in the card; no hand / no bidding = no card;
    62 is a minimum height, long answers (up to 100 characters) wrap; long suits (7 cards)
    shrink to fit; no Home icon on this page (not in the design).
  - After answering (not in the design), proposed: correct button filled `#1F4D3A` with ✓, wrong
    pick `#A3392C` with ✗, the rest faded; Correct / Incorrect banner, 💡 Help card and Next in
    the same palette.
  - **Decided 2026-12-20: one tap answers at once, as today** (no "Check answer" step); the
    brief's select-then-change behaviour is not built.
  - Fonts approved 2026-12-20 and installed: `@expo-google-fonts/source-serif-4`,
    `@expo-google-fonts/source-sans-3`.
  - Claude's choices while building, for review: answers over 20 characters use 18, not 26
    (`QUIZ_LONG_ANSWER_LENGTH`); answer-button border `#B3AA97` read from the image; score card
    restyled too (same screen); suit columns share spare width, so 7-card suits stay at 26
    instead of shrinking.
- [x] B39. Done by `#code` 2026-12-20 (user: "yes just colours, nothing else to revert"): **revert everything to how it looked before all the colour
  changes** (before B31), then design each page in turn, from the start.
  - Goes: B31–B35 and B38 looks — blue / green top bars, gradient and waves, purple / green /
    orange rows, navy headings, cream quiz page, fonts, four-square Home icon, custom back arrow.
    Back: plain white pages, standard top bar, brown (`#92400e`) rows, light green question
    panels, grey author headings. Unused components and constants removed.
  - Stays (not colour): B28 Use returns home; B29 score card (brown title banner, "7/10", banded
    %); B30 saved results (badge, "2/5 done"); B37 "Incorrect"; "💡 Help" heading.
  - Packages (`expo-linear-gradient`, `react-native-svg`, the two fonts) stay installed, unused,
    until the page designs are settled; remove then if still unused.
  - The green / cream design stays on record in B38, so it can be rebuilt.
- [ ] B40. (Home, subject and question sets done; the rest moved to CLAUDE.md outstanding items
  2026-12-20.) Design the pages one at a time, in this order: home, subject, question sets, quiz,
  score, update. Each page is agreed before it is coded.
- [x] B41. Home page, done by `#code` 2026-12-20: the application name on a dark emerald green
  top bar (`#1F4D3A`, from the user's design), white text, centred. Home only; the other
  screens keep the standard bar until their turn.
- [x] B42. Home page, done by `#code` 2026-12-20: the question set box matches the
  app name bar, and Change stands out. Box background pale green `#E3EDE6`, 2px border
  `#1F4D3A`, set name in `#1F4D3A` (20, bold), levels in `#4F5851` (14); Change is a solid
  `#1F4D3A` button, white bold text (16), at least 44 high. The whole box stays tappable.
- [x] B43. Home page, done by `#code` 2026-12-20, raised 2026-12-20: remove the › from the Change button, so it reads "Change".
- [x] B44. Home page, done by `#code` 2026-12-20: author headings. Name in
  dark green `#1F4D3A` (20, bold), no background, a 2px `#1F4D3A` line under it across the page,
  more space above each author (20).
- [x] B45. Home page, done by `#code` 2026-12-20: subject rows (ListRow).
  white card, 1px `#1F4D3A` border, name `#1F4D3A` (18, bold), detail `#4F5851` (14), icon
  `#1F4D3A`. ListRow is shared, so the quiz rows on the subject screen change too; their result
  badge becomes a pale green `#E3EDE6` pill, text still in the score-band colour.
- [x] B46. Home page, done by `#code` 2026-12-20: each author in its own box (author name and that author's
  subjects inside); name bold, no underline; a small gap between author boxes. Values:
  box white, 1px `#B3AA97` border, radius 8, padding 12; gap between boxes 12; name stays 20,
  `#1F4D3A`; subject cards inside pale green `#E3EDE6`, no border.
- [x] B47. Home page, done by `#code` 2026-12-20: Change sits right next to the set name (International), same
  height as the name, blue background. Values: `#1d4ed8` (the app's other buttons), white
  bold 15, height 28 = the name's line; levels on the line below. Whole box stays tappable.
- [x] B48. Home page, done by `#code` 2026-12-20: question set box blue, to differ from the rest; its text
  black except the button's. Values: background light blue `#BFDBFE`, 2px border
  `#1d4ed8` (the Change button's blue), set name and levels `#000000`; button unchanged.
- [x] B49. Home page, done by `#code` 2026-12-20: swap the author and subject backgrounds (author box pale
  green `APP_PALE_COLOR`, subject rows white) and remove the › from the subject rows. ListRow is
  shared, so the subject screen's quiz rows turn white too; they keep their ▶, and
  their result badge goes pale green so it still shows on white.
- [x] B50. Done by `#code` 2026-12-20: ListRow name and detail line in black (`#000000`), on home and the
  subject screen.
- [x] B51. Subject screen (the user's "reference page"), done by `#code` 2026-12-20: same scheme as home's
  author boxes: quiz rows (white, black text) inside one pale green box with the same border; ▶
  removed. The result badge keeps its green / amber / red text. The box is one
  shared component, `ListBox` (user agreed: change one, both change). The green top bar was
  offered and not taken; this screen's bar stays standard.
- [x] B52. Subject screen, done by `#code` 2026-12-20: its title is the same block as on home's subject list —
  ListBox headed with the author, then the subject's ListRow (name, counts, "2/5 done") — but not
  tappable (ListRow `onPress` optional); the quizzes follow in their own ListBox below. Home and this
  screen use the same components and the same counts function. The top bar reads
  "Quizzes" instead of repeating the subject name.
- [x] B53. Done by `#code` 2026-12-20: ListBox outline dark green (`APP_BAR_COLOR`), 2px like the question set
  box (was 1px beige-grey); applies to home's author boxes and both boxes on the subject screen.
  `APP_BORDER_COLOR` is then unused → removed.
- [x] B54. Subject screen, done 2026-12-20 (user: "Yes, revert to subject name"): remove the title block (author, subject, counts) added in
  B52; only the quizzes' box stays. The top bar shows the subject name again instead of
  "Quizzes", so the page still says which subject it is.
- [x] B55. Question sets screen, done by `#code` 2026-12-20: the set in use looks like home's
  question set box (`SET_BOX_COLOR`, 2px `SET_BUTTON_COLOR` outline); the other sets white with the
  same outline; all text black, set name 20 bold, other lines 14; buttons `SET_BUTTON_COLOR` with
  white text, "In use" grey; headings "On this phone" / "Get more" black, 20 bold.
- [x] B56. Done by `#code` 2026-12-20 (user: "butter"): subject rows on a yellow background that goes
  with the green: soft butter yellow `#FFF4CC` (not taken: paler `#FFFAE5`, stronger `#FFE999`).
  ListRow is shared, so the quiz rows change too; result badge to white.
- [x] B57. Done by `#code` 2026-12-20: subject title not bold, and italic (ListRow name: weight normal, italic,
  size 18 unchanged). Shared, so the quiz names on the subject screen change too.
- [x] B58. Done by `#code` 2026-12-20 (user: "use your suggested fonts"): the app sets its own
  font, the same on every device: Source Sans 3 everywhere (package already installed), regular, italic
  and bold, loaded in _layout.tsx.
- [x] B59. Done by `#code` 2026-12-20: author name dark green and size 18 (was 20; ListBox heading). It is
  already `#1F4D3A`, which can pass for black at this size. User chose
  "clearer green": `#166534` for the author name only; bar and outlines keep `#1F4D3A`.
- [x] B60. Done by `#code` 2026-12-20: author name size 16 (was 18, stays bold); subject title size 14 (was 18)
  and bold. Read as bold italic (the italic was asked for in B57), which needs the font's bold italic
  file loaded too. Shared, so quiz names change as well. The counts stay 14;
  making them 13 is offered, not agreed.
- [x] B61. Subject screen, done by `#code` 2026-12-20 (user: "subject in place of author, references in place of
  subjects in the list"): the ListBox is headed with the subject name, styled exactly as the author
  on home. The top bar copies home's too (dark green, "rs7 Bridge Quiz" white and
  centred) plus the back arrow, so the subject name is not shown twice.
- [x] B62. Done by `#code` 2026-12-20: the "rs7 Bridge Quiz" top bar less high (now 64 in the PC browser, about
  56 on Android, plus the status-bar strip). The standard bar's height cannot be set, so it needs our
  own bar: new component `AppBar` via the stack's `header` option, on home and the subject screen.
  Agreed: height 44 (same on every device), plus the status-bar strip on phones; same colours,
  centred title size 18, back arrow with a 44 x 44 tap area on the subject screen.
- [x] B63. Done by `#code` 2026-12-20: the green "rs7 Bridge Quiz" AppBar on every screen (quiz, question sets
  and update too), with the back arrow on all but home. As "Question sets" is then no
  longer in the bar, the first heading there reads "Question sets on this phone".
- [x] B64. Quiz screen, done by `#code` 2026-12-20: the quiz name in a box like home's question set box (light blue
  `SET_BOX_COLOR`, 2px `SET_BUTTON_COLOR` outline, black, 20 bold). The box's second line
  holds "Question 1 of 34" and, right, "75% correct" (14, black); long names wrap; the same box
  (name only) replaces the score page's brown banner (`QUIZ_COLOR` then unused → removed); one
  shared component `BlueBox` for home's question set box, the quiz header and the score page.
- [x] B65. Home page, done by `#code` 2026-12-20: the question set box reads "Subjects: International" (the set's
  name after "Subjects: ").
- [x] B66. Home page, done by `#code` 2026-12-20: the Change button was still too high: height 22 (was
  28), text 13 (was 15), centred on the name's line; the whole box stays tappable.
- [x] B67. Home page, done by `#code` 2026-12-20: "Subjects:" not bold and much smaller: regular, size
  14 (was bold 20), black, on the same line as the set's name, which stays bold 20 (BlueBox gets an
  optional `label`).
- [x] B68. Quiz screen, done by `#code` 2026-12-20: radio-button look for the answers: a 22 circle
  left of each answer (2px outline `#4b5563`, white inside); the picked answer's circle gets a filled
  dot; on the green / red buttons the circle and dot are white. One tap still answers; button
  colours after answering unchanged. Screen readers hear a radio button (picked or not).
- [x] B69. Quiz screen, done by `#code` 2026-12-20: the radio circle was too big; the user wanted it the size of the
  inner dot of a wrong answer, so 10 (was 22). No separate dot, as there is no room for
  one: the picked answer's circle is filled white, the others are outlines (1.5); gap to the text 10.
- [x] B70. Quiz screen, done by `#code` 2026-12-20: the progress line reads "2/40" (was "Question 2 of 40") with
  the percentage right next to it on the left: "2/40 · 50% correct" ("1/40" alone before the first
  answer). BlueBox's `detailRight` is then unused → removed.
- [x] B71. **Dropped 2026-12-20:** renaming the author "NZ Bridge" to "NZB" by SQL in
  rs7-bridgeschool (user: "no need to do the rename"). The author stays "NZ Bridge".

## Changes
### src/data/quiz.json
- Replaced with rs7-bridgeschool's v3 export `rs7-bridgeschool-international.json` (built-in
  set: 19 quizzes, 368 questions, 298 KB).

### src/types.ts
- Contract v3: `QuizData` keys are table names (`texp_set`, `tsb_subject`, `trf_reference`,
  `tqq_questions`). New `table_Set`, `table_SetListRow`, `QuestionSet`, `Quiz`.

### src/constants.ts
- Removed `QUIZ_MAXQUESTIONS` (D10) and `RFID_ORDER` (order comes from the file).
- Added `QUESTIONSET_BASE_URL`, `QUESTIONSET_LIST_FILENAME`, `QUESTIONSET_FETCH_TIMEOUT_MS`
  (15000), `QUESTIONSET_MAXBYTES` (3 MB), `QUESTIONSET_EXP_VERSION` (3) and
  `QUESTIONSET_BUILTIN_ID` ('builtin'). The last two were not listed in D7: they keep the
  version number and the built-in id out of the code.

### src/questionSetCheck.ts (new)
- Hand-written runtime check of a set file and of the list file. Checks size first, then
  `exp_version` (clear "update the app" message), then every table's columns. A `qq_rfid` must be
  0 or in `trf_reference`. Never throws.

### src/questionSetRemote.ts (new)
- Fetches the list file and a set file (by `exp_filename`) from R2, with a 15 s timeout. Any
  failure comes back as a readable message.

### src/questionSetStore.ts (new)
- Built-in set from `quiz.json`. Downloaded sets are stored as `<exp_filename>` in the document
  folder `quizsets/`. A save replaces any held copy with the same `exp_title`. The active id is
  kept in `rs7_bq_settings.json`. File names are restricted to `[A-Za-z0-9._-]+.json`, so a list
  entry can't write outside the folder.
- Choice made while coding: a downloaded set with the built-in set's title (International) takes
  the built-in's place in the list. Deleting it brings the built-in back.

### src/questionSetContext.tsx (new)
- Provider and hook sharing the held sets, the active set and its quizzes. Starts on the
  built-in set so the first screen never waits. Falls back to the set with the built-in title,
  then the first held set, when the remembered set has gone.

### src/quizData.ts
- Now `setQuizzes(data)` / `findQuiz(data, sb_sbid, rf_rfid)`: quizzes are derived per the
  agreed rule (subjects in file order; one per reference, or one whole subject when `qq_rfid` =
  0). No cap.

### src/app/_layout.tsx
- Wrapped in `QuestionSetProvider`. Routes `quiz/[sb_sbid]/[rf_rfid]` and `sets` added.

### src/app/quiz/[rf_rfid].tsx → src/app/quiz/[sb_sbid]/[rf_rfid].tsx
- Moved (git mv) to the D9 route. Reads the quiz from the active set via `findQuiz`, and the
  title is `Quiz.title`.

### src/components/QuizSummary.tsx
- Prop `rf_desc` → `title`, because a quiz can be a whole subject (`sb_title`).

### src/components/ReferenceRow.tsx → src/components/QuizRow.tsx
- Props `reference` + `questionCount` → `quiz`.
- B16: renamed (git mv) to `QuizRow`, component and file, because a row is now any quiz,
  including a whole subject. `index.tsx` import, JSX and header updated.

### src/app/index.tsx
- Lists the active set's quizzes. A header shows the set's `exp_title` and `sb_level` and has a
  "Change ›" link to Question sets.

### src/components/QuestionSetRow.tsx (new)
- B10: one row component for both lists on the sets screen (title, levels, detail line, export
  date, action buttons), built once rather than as two similar rows. `ReferenceRow` is a
  different shape (a tappable quiz), so it isn't reused.

### src/app/sets.tsx (new)
- "On this phone" (Use / In use, and Delete with confirm for downloads) and "Get more" ("Show
  available sets" → rows with the D8 status: Download / Update / Downloaded / Needs a newer
  app). A download is checked, stored and made active.

### docs/store/privacy-policy.md
- The app connects only when you ask, to download sets from Cloudflare R2. Nothing about you is
  sent. Sets stay on the phone. Cloudflare's own request logs are mentioned.

### .claude/CLAUDE.md
- Architecture: question sets, R2, contract v3, quiz derivation, store builds' only network
  use. Decisions: `RFID_ORDER` and the 50 cap removed.

### app.json
- `expo.version` 1.0.0 → 1.1.0.

### app.config.ts (new)
- B17: returns app.json unchanged, except when `EXPO_PUBLIC_DISTRIBUTION` = 'test', when it sets
  the test name, package and scheme. Uses the existing `EXPO_PUBLIC_DISTRIBUTION` variable (as
  `production` does with 'store') rather than a new `APP_VARIANT`. The four test values are
  named consts in this file, not src/constants.ts, because it runs in Node at build time.
  Checked with `npx expo config`: both variants resolve as intended.

### eas.json
- B17: new `test` profile (APK, internal, autoIncrement, `EXPO_PUBLIC_DISTRIBUTION`='test').

### package.json
- B17: script `build:android:test`.

### src/constants.ts
- B17: `TEST_BUILD`.

### src/app/index.tsx
- B17: no GitHub release check or update banner when `TEST_BUILD`.

### src/quizData.ts
- B18: `percentCorrect(correctCount, answeredCount)`, a whole-number percentage. It's one
  function used by both the quiz screen and the end score, so the two can't round differently.

### src/app/quiz/[sb_sbid]/[rf_rfid].tsx
- B18: the progress line is a row: "Question x of y" on the left and, from the first answer,
  "nn% correct" on the right. Answered = the questions before this one, plus this one once
  picked.

### src/components/QuizSummary.tsx
- B18: the score reads "7 out of 10 correct (70%)".

### B21 / B22 — subjects first, then a subject's quizzes
- **src/types.ts**: new `QuizSubject` { sb_sbid, sb_title, quizzes }.
- **src/quizData.ts**: `setSubjects(data)` groups `setQuizzes` by subject, in `tsb_subject`
  order, leaving out subjects with no quiz. `findSubject(data, sb_sbid)` finds one subject.
  `countLabel(count, singular, plural)` gives "1 quiz" / "5 questions".
- **src/questionSetContext.tsx**: the context gives `subjects` instead of `quizzes`, which nothing
  else used.
- **src/components/QuizRow.tsx → ListRow.tsx** (git mv): one row for both lists, with props
  `title`, `detail` and `icon`. `ROW_ICON_OPEN` (›) is for a subject and `ROW_ICON_PLAY` (▶) for
  a quiz. B22: the name is one line, ending in "…" when too long. **Choice made during `#code`:**
  the user was asked "one shared row vs a separate SubjectRow". The answer restated the flow
  without picking, so the recommended shared row was used. Easy to change.
- **src/app/index.tsx**: lists subjects ("5 quizzes · 25 questions"). A tap opens
  `/subject/[sb_sbid]`.
- **src/app/subject/[sb_sbid].tsx** (new): title `sb_title`. Lists the subject's quizzes
  ("5 questions"), even a single one, and a tap opens the quiz. It shows a message if the
  subject isn't in the active set. A `qq_rfid` 0 subject shows its one whole-subject quiz.
- **src/app/_layout.tsx**: `subject/[sb_sbid]` screen added.
- Quiz screen unchanged: "Back to quizzes" now returns to the subject's quiz list.
- Checked `setSubjects` on the four R2 sets: International 10 subjects (Andrew Robson 4,
  Lebensohl 5, 2/1 3, the rest 1), NZB Beginners 4, Improvers 3, Intermediate 13, each with
  1 quiz.

### src/data/quiz.json (again)
- B19b: replaced with the 2026-12-19 export (exp_exported_at 2026-12-18T21:33:48.091Z), the same
  file as on R2. It holds no `<span`. B19a and B21a were done in rs7-bridgeschool.
- Checked all five R2 files by running the app's own `checkSetList`/`checkQuestionSet` and
  `setQuizzes` under Node (a scratchpad copy; no project change). All pass. The R2 files are
  byte-identical to the local export. Every subject in every set now has a reference
  (`qq_rfid` 0: none), no reference is without questions, every question lands in a quiz, and
  no help text has HTML. Sets: International 10 subjects / 19 quizzes / 368 questions; NZB
  Beginners 4 / 4 / 108 (was 109); NZB Improvers 3 / 3 / 37; NZB Intermediate 13 / 13 / 232.

### B25 — unchecked export (2026-12-20)
- **src/types.ts**: `qq_ans` may be null. New `QuizQuestion` (a question with answers) is what
  `Quiz.questions` holds.
- **src/questionSetCheck.ts**: `qq_ans` may be null or empty. `questionLinkError` and
  `isAnswerList` are removed, so a `qq_rfid` not in `trf_reference` no longer rejects the set.
  `wh_title` is checked when present (string or null).
- **src/quizData.ts** `setQuizzes`: questions with no answers are skipped (`hasAnswers`). A
  question whose `qq_rfid` is 0 or not one of its subject's references goes into the
  whole-subject quiz (`sb_title`, rf_rfid 0), listed first.
- **src/app/quiz/[sb_sbid]/[rf_rfid].tsx**: `shuffledChoiceOrders` takes `QuizQuestion[]`.
- **src/app/sets.tsx** `setDetail`: the question count is the questions in quizzes, so skipped
  ones aren't counted.
- Tested with broken data (scratchpad copy of NZB Improvers: 2 questions with no answers, 1
  `qq_rfid` 99999, 1 of another subject, 1 null author). The set is accepted. Stayman: 12 in
  its quiz, 2 in a new "NZB Improver 01 Stayman" whole-subject quiz, and 2 skipped. The
  null-author subject is listed last.

### B27 — authors (2026-12-20)
- **src/types.ts**: `table_Reference.wh_title?` and `QuizAuthor` added.
- **src/quizData.ts**: `setAuthors` groups subjects by their first reference's `wh_title`,
  authors A–Z, with null last.
- **src/questionSetContext.tsx**: gives `authors` instead of `subjects`.
- **src/app/index.tsx**: an author heading ("Unknown author" when null), then that author's
  subject rows.
- **src/data/quiz.json**: the 2026-12-20 export (exp_exported_at 2026-12-19T19:28:43.208Z), the
  same file as on R2, with authors. International: Andrew Robson; Gavin Wolpert (Multi Landy,
  2/1); Mark Hugger (Lebensohl); Pete Hollands (6 subjects).

### B23 — ScreenScroll (2026-12-20)
- **src/components/ScreenScroll.tsx** (new): ScrollView with padding 16, gap (default 10) and
  bottom padding 16 + the safe-area bottom inset (`react-native-safe-area-context`). It takes a
  `ref` (React 19 ref prop) for the quiz screen's scroll-to-top.
- Used by all five screens (index, subject, quiz, sets, update; update keeps gap 12), each
  losing its own `screen`/`list` style. No bare ScrollView is left.

### B28 — Use returns home; download doesn't change the set (2026-12-20)
- **src/app/sets.tsx**: new `handleUse` (chooseSet, then `router.back()` to the subject list),
  passed to `heldActions` in place of `chooseSet`. `handleDownload` no longer calls `chooseSet`,
  so a download only stores the set and several can be downloaded in one visit. Header NOTES and
  history updated.

### B30 — last result per quiz (2026-12-20)
- **src/types.ts**: `QuizResult` { correctCount, answeredCount, total, date } and `QuizResults`
  (keyed by rf_rfid as text).
- **src/quizResultStore.ts** (new): `readQuizResults` / `writeQuizResults` on
  `rs7_bq_results.json` in the document folder; invalid entries skipped; never throws.
- **src/quizResultContext.tsx** (new): `QuizResultProvider` / `useQuizResults` → `results`,
  `saveResult(rf_rfid, result)` (a ref keeps back-to-back saves cumulative; a save made before
  loading finishes wins over the stored copy).
- **src/app/_layout.tsx**: wrapped in `QuizResultProvider`.
- **src/app/quiz/[sb_sbid]/[rf_rfid].tsx**: `handlePick` saves { right, answered = index+1,
  total, now } after every answer, unless rf_rfid is 0.
- **src/app/subject/[sb_sbid].tsx**: `rowResult` → badge "28/34 (82%)" (part-way: right /
  answered) in `scoreColor`, passed to `ListRow` `result`.
- **src/app/index.tsx**: `subjectDetail` adds " · 2/5 done" once any quiz of the subject has a
  result (Claude's choice: nothing shown at 0 done).
- **src/quizData.ts**: `scoreColor` (moved from QuizSummary; used by score card and badges).
- **docs/store/privacy-policy.md**: last score of each quiz saved on the phone, never sent;
  "does not collect, store or share" → "does not collect or share"; dated 20 December 2026.
- **.claude/CLAUDE.md**: "results never stored" replaced by the new decision.

### B31 / B32 — colour scheme, whole app (2026-12-20)
- **package.json**: `expo-linear-gradient`, `react-native-svg` (`npx expo install`, SDK 58).
- **src/constants.ts**: SCORE_COLOR_*, HEADER_COLOR, BACKGROUND_COLORS, WAVE_COLORS,
  NAVY_TEXT_COLOR, SEAT_COLORS, SUIT_PANEL_COLORS, QUESTION_PANEL/TEXT_COLOR, ANSWER_COLORS,
  ANSWER_BORDER_COLORS, ANSWER_CORRECT/WRONG_COLOR, LEVEL_COLORS, ACTION_COLOR,
  ACTION_SECONDARY_COLOR, PANEL_COLOR; QUIZ_COLOR removed.
- **src/components/ScreenBackground.tsx** (new): LinearGradient + three SVG waves, no taps.
- **src/components/ScreenScroll.tsx**: draws ScreenBackground behind the scroll view.
- **src/components/SectionHeading.tsx** (new): navy band title (authors, sets, update).
- **src/app/_layout.tsx**: Stack `screenOptions` blue header, white bold title / tint; light
  status bar (`expo-status-bar`).
- **src/components/ListRow.tsx**: `level` prop (row colour) and optional `result` badge; rounded,
  white-bordered, raised.
- **src/app/index.tsx**: purple set banner with "Change ›" pill; SectionHeading authors; green
  subject rows; navy version text.
- **src/app/subject/[sb_sbid].tsx**: orange quiz rows.
- **src/components/QuizBidding.tsx**: four seat-coloured columns (fixed-height cells keep rounds
  level), bold navy seat names and bids.
- **src/components/QuizHands.tsx**: seat-name column + four suit-coloured columns, suit symbol
  26 pt, bold card values. **SuitSymbol.tsx**: optional `size` prop, bold.
- **src/components/QuizChoices.tsx**: pink panel, `#C2185B` question text; buttons coloured by
  display position (`buttonLook`), border 3, min height 54, 19 pt bold navy, shadow; answered:
  ✓ dark green / ✗ dark red, others opacity 0.45.
- **src/components/QuizFeedback.tsx**: result on a green / red banner; help on a white panel
  headed "💡 Help"; Next in ACTION_COLOR, raised.
- **src/components/QuizSummary.tsx**: banner HEADER_COLOR; score card white panel; buttons
  ACTION_COLOR / ACTION_SECONDARY_COLOR.
- **src/components/QuestionSetRow.tsx**: purple card, white text and buttons, active = gold
  border. **src/app/sets.tsx**: SectionHeadings, navy notes, raised ACTION_COLOR button.
- **src/app/update.tsx**: SectionHeading, steps on a white panel. **UpdateBanner.tsx**:
  ACTION_COLOR, white border.
- **.claude/CLAUDE.md**: colour-scheme decision; outstanding shared-component note updated.

### B33 — updated brief (2026-12-20)
- **src/constants.ts**: SEAT_COLORS North `#A8E68A`, East `#8BD3F5`, South `#FFC16B`, West
  `#C7A5F2`; SUIT_PANEL_COLORS S `#C6EBA6`, H `#FFB2C8`, D `#FFD09A`, C `#D2B8F3`.
- **src/components/HeaderHomeButton.tsx** (new): white four-square SVG icon in a lighter
  circle; tap → `router.dismissAll()` back to the subject list.
- **src/app/_layout.tsx**: `headerRight` = HeaderHomeButton on every screen except home.
- **src/components/QuizChoices.tsx**: answer-button gap 12 → 16.

### B34 — bidding and hands reverted (2026-12-20)
- **src/components/QuizBidding.tsx, QuizHands.tsx, SuitSymbol.tsx**: restored to their committed
  (pre-B31) versions with `git checkout HEAD --` — the B31/B33 column layout, per-seat/per-suit
  colours, `size` prop and bold are gone.
- **src/constants.ts**: `SEAT_COLORS` and `SUIT_PANEL_COLORS` removed (unused).
- **.claude/CLAUDE.md**: colour-scheme line no longer mentions seat/suit colours.

### B35 — question panel reverted (2026-12-20)
- **src/components/QuizChoices.tsx**: restored to its committed (pre-B31) version with
  `git checkout HEAD --` — light green panel, red bold question text, white answer buttons;
  answered = solid green / red, others grey; no ✓/✗ marks, no position colours.
- **src/constants.ts**: `QUESTION_PANEL_COLOR`, `QUESTION_TEXT_COLOR`, `ANSWER_COLORS`,
  `ANSWER_BORDER_COLORS` removed (unused); `ANSWER_CORRECT/WRONG_COLOR` kept for the feedback
  banner.
- **.claude/CLAUDE.md**: colour-scheme line updated.

### B37 — "Incorrect" (2026-12-20)
- **src/components/QuizFeedback.tsx**: banner "✗ Wrong — the answer is …" → "✗ Incorrect — the
  answer is …"; header description and history updated.

### B38 — green / cream quiz page (2026-12-20)
- **package.json**: `@expo-google-fonts/source-serif-4`, `@expo-google-fonts/source-sans-3`.
- **src/constants.ts**: `QUIZ_COLORS`, `QUIZ_FONTS`, `QUIZ_FONT_SIZES`, `QUIZ_BUTTON_HEIGHT` 62,
  `QUIZ_BACK_SIZE` 56, `QUIZ_SEGMENTS_MAX` 10, `QUIZ_LONG_ANSWER_LENGTH` 20; unused
  `ANSWER_CORRECT/WRONG_COLOR` and `ACTION_SECONDARY_COLOR` removed.
- **src/components/QuizCard.tsx, QuizProgress.tsx, HeaderBackButton.tsx** (new): the cream card;
  "Question x of y · 75% correct" with the bar; the 56-px back arrow.
- **src/app/_layout.tsx**: loads four font files; `QUIZ_SCREEN_OPTIONS` (green bar, centred serif
  title, back arrow, no Home icon).
- **src/components/ScreenScroll.tsx**: optional plain `background`.
- **src/quizData.ts**: `SEATS` (moved from QuizBidding), `bidderSeat`.
- **QuizBidding, QuizHands, QuizChoices, QuizFeedback, QuizSummary, SuitSymbol**: restyled; "?"
  circled; hands as heading + four suit columns; answer circles, ✓ / ✗, accessibility labels.
- **src/app/quiz/[sb_sbid]/[rf_rfid].tsx**: QuizProgress, cream background. One tap still answers.
- **.claude/CLAUDE.md**: colour-scheme decision updated.

### B29 — score card (2026-12-20)
- **src/constants.ts**: `SCORE_GOOD_PERCENT = 80`, `SCORE_FAIR_PERCENT = 50` (agreed 2026-12-20).
- **src/components/QuizSummary.tsx**: title on a `QUIZ_COLOR` banner, white text; score as
  "7/10" (48, bold); percentage on its own line (32) coloured by `scoreColor` — green
  `#15803d` ≥80, amber `#b45309` ≥50, else red `#b91c1c` (colours local styling constants);
  small grey "correct" label.

### B39 — all colour changes reverted (2026-12-20)
- **QuizBidding, QuizHands, SuitSymbol, QuizChoices, UpdateBanner**: restored to their committed
  versions. **QuizFeedback**: the same, keeping "Incorrect" (B37) and the "💡 Help" heading.
- **src/constants.ts**: `QUIZ_COLOR` back; every colour-scheme and green / cream constant removed;
  `SCORE_*` kept.
- **src/app/_layout.tsx**: plain `Stack` (standard top bar, no fonts, no header buttons);
  `QuizResultProvider` kept.
- **src/components/ScreenScroll.tsx**: plain scrolling page, navigation-bar room kept.
- **src/components/ListRow.tsx**: `QUIZ_COLOR` rows, `level` prop removed; result badge kept.
- **src/app/index.tsx, subject/[sb_sbid].tsx, quiz/[sb_sbid]/[rf_rfid].tsx, sets.tsx, update.tsx,
  QuizSummary, QuestionSetRow**: original styles; Use-returns-home, "2/5 done", badges, saved
  results and the B29 score card kept.
- **src/quizData.ts**: `SEATS` and `bidderSeat` removed (unused).
- **Deleted**: ScreenBackground, SectionHeading, HeaderHomeButton, HeaderBackButton, QuizCard,
  QuizProgress.
- Packages stay installed, unused, until the page designs are settled.
- **.claude/CLAUDE.md**: colour decisions replaced.

### B41 — green app-name bar on home (2026-12-20)
- **src/constants.ts**: `APP_BAR_COLOR = '#1F4D3A'`.
- **src/app/_layout.tsx**: `HOME_OPTIONS` — green bar, white centred title, white status icons;
  `SCREEN_OPTIONS` — dark status icons on the other screens (Android falls back to white).

### B42 — question set box on home (2026-12-20)
- **src/constants.ts**: `APP_PALE_COLOR = '#E3EDE6'`, `APP_LABEL_COLOR = '#4F5851'`.
- **src/app/index.tsx**: pale green box, dark green border and set name; Change is a solid green
  button, 44 high. The whole box still opens Question sets.

### B43 / B44 / B45 — Change, authors, subject rows (2026-12-20)
- **src/app/index.tsx**: "Change" without the ›; author names dark green, 20 bold, line under,
  20 clear above (page gap 10 + margin 10).
- **src/components/ListRow.tsx**: white card, dark green border and text; also the quiz rows on
  the subject screen; result badge pale green.
- **src/constants.ts**: descriptions only (`QUIZ_COLOR` is now just the score card's banner).

### B46 / B47 — author boxes, Change by the set name (2026-12-20)
- **src/app/index.tsx**: each author in a white bordered box; name bold, no line; page gap 12;
  Change is blue, right after the set name, both `SET_TITLE_HEIGHT` (28) high; levels below.
- **src/components/ListRow.tsx**: pale green card, no border; result badge white.
- **src/constants.ts**: `APP_BORDER_COLOR = '#B3AA97'`.

### B48 — blue question set box (2026-12-20)
- **src/constants.ts**: `SET_BOX_COLOR = '#BFDBFE'`, `SET_BUTTON_COLOR = '#1d4ed8'`.
- **src/app/index.tsx**: box light blue, blue border, set name and levels black.

### B49 — author and subject backgrounds swapped (2026-12-20)
- **src/app/index.tsx**: author box pale green; subject rows have no icon.
- **src/components/ListRow.tsx**: white card; `icon` optional, `ROW_ICON_OPEN` removed; result
  badge pale green.

### B50 / B51 — black row text, subject screen matches home (2026-12-20)
- **src/components/ListBox.tsx**: new shared pale green box (optional heading), used by home and
  the subject screen.
- **src/components/ListRow.tsx**: name and counts black; `icon` prop and `ROW_ICON_PLAY` removed.
- **src/app/index.tsx, subject/[sb_sbid].tsx**: rows inside ListBox.
- **src/constants.ts**: `APP_LABEL_COLOR` removed (unused).

### B52 — subject title block on the subject screen (2026-12-20)
- **src/app/subject/[sb_sbid].tsx**: title block (author ListBox + subject ListRow, not tappable)
  above the quizzes' ListBox.
- **src/app/_layout.tsx**: this screen's top bar reads "Quizzes".
- **src/components/ListRow.tsx**: `onPress` optional.
- **src/quizData.ts**: `subjectDetail` moved from home, used by both. **src/constants.ts**:
  `AUTHOR_UNKNOWN` moved from home.

### B53 — dark green box outline (2026-12-20)
- **src/components/ListBox.tsx**: outline `APP_BAR_COLOR`, 2 wide. **src/constants.ts**:
  `APP_BORDER_COLOR` removed.

### B54 — title block removed (2026-12-20)
- **src/app/subject/[sb_sbid].tsx**, **_layout.tsx**: title block gone; top bar shows the subject
  name. **src/components/ListRow.tsx**: `onPress` required again. `subjectDetail` stays in
  quizData.

### B55 — Question sets screen (2026-12-20)
- **src/components/QuestionSetRow.tsx**: blue 2-wide outline on every set; the one in use light
  blue; black text, name 20, lines 14; "In use" a darker grey (`#6b7280`) so it reads on blue.
- **src/app/sets.tsx**: headings 20 black, notes and messages 14 black (messages bold), list
  button `SET_BUTTON_COLOR`.

### B56 — butter-yellow rows (2026-12-20)
- **src/constants.ts**: `ROW_COLOR = '#FFF4CC'`. **src/components/ListRow.tsx**: uses it; result
  badge white.

### B57 / B58 — app font, italic subject titles (2026-12-20)
- **src/constants.ts**: `APP_FONTS` (Source Sans 3 regular, italic, bold).
- **src/app/_layout.tsx**: loads the three files; top-bar titles bold in the same font.
- **Every screen and component with text**: `fontFamily` from `APP_FONTS` in place of
  `fontWeight` (600/700/800 all → bold); sizes and colours unchanged. SuitSymbol untouched.
- **src/components/ListRow.tsx**: name italic, not bold.

### B59 — author name (2026-12-20)
- **src/constants.ts**: `AUTHOR_COLOR = '#166534'`. **src/components/ListBox.tsx**: heading uses
  it, size 18.

### B60 — author 16, subject 14 bold italic (2026-12-20)
- **src/components/ListBox.tsx**: heading 16. **src/components/ListRow.tsx**: name 14, bold italic.
- **src/constants.ts, src/app/_layout.tsx**: `APP_FONTS.boldItalic` loaded in place of `italic`
  (no longer used).

### B61 — subject screen a copy of home (2026-12-20)
- **src/app/subject/[sb_sbid].tsx**: ListBox headed with `sb_title`; no title of its own.
- **src/app/_layout.tsx**: `HOME_OPTIONS` → `APP_BAR_OPTIONS`, used by home and the subject screen.

### B62 — lower top bar (2026-12-20)
- **src/components/AppBar.tsx**: new; 44 high plus the phone's status strip, centred title, back
  arrow. **src/constants.ts**: `APP_BAR_HEIGHT = 44`.
- **src/app/_layout.tsx**: `APP_BAR_OPTIONS` uses it through `header`.

### B63 / B64 — green bar everywhere, blue quiz header (2026-12-20)
- **src/app/_layout.tsx**: AppBar on every screen; white status icons set once (`StatusBar`), so
  the per-screen `statusBarStyle` and its iOS setting are no longer needed.
- **src/components/BlueBox.tsx**: new; home's question set box, the quiz header, the score page.
- **src/app/quiz/[sb_sbid]/[rf_rfid].tsx**: name, question number and running score in the box.
- **src/components/QuizSummary.tsx**: BlueBox in place of the brown banner.
- **src/app/sets.tsx**: "Question sets on this phone". **src/constants.ts**: `QUIZ_COLOR` removed.

### B65 / B66 — "Subjects:" label, lower Change button (2026-12-20)
- **src/app/index.tsx**: box title "Subjects: " + the set's name.
- **src/components/BlueBox.tsx**: button 22 high, text 13.

### B67 — small "Subjects:" label (2026-12-20)
- **src/components/BlueBox.tsx**: optional `label`, regular 14, inside the title's line.
- **src/app/index.tsx**: passes "Subjects:".

### B68 — radio-button answers (2026-12-20)
- **src/components/QuizChoices.tsx**: circle left of each answer, white dot in the picked one,
  radio accessibility role; `choiceTextStyle` folded into the button list.

### B69 — smaller radio circle (2026-12-20)
- **src/components/QuizChoices.tsx**: circle 10, filled white when picked (no inner dot), outline
  1.5, gap 10.

### B70 — shorter progress line (2026-12-20)
- **src/app/quiz/[sb_sbid]/[rf_rfid].tsx**: "2/40 · 50% correct". **src/components/BlueBox.tsx**:
  `detailRight` removed.

## Testing
- [ ] B68 / B69, quiz: each answer has a small empty circle on its left. One tap answers: your pick's
  circle is filled white, on green if right, red if wrong; when wrong, the right answer is green with an
  empty circle. The other circles stay grey. Long answers wrap beside the circle.
- [ ] B63, every screen (home, subject, quiz, score, question sets, update): the same low dark green
  bar with "rs7 Bridge Quiz"; a white back arrow on all but home, going back one page. On the
  phone, the clock and battery icons are white everywhere.
- [ ] B64, quiz: the quiz name is in a light blue box with a blue outline, like home's question set
  box, with "1/34" below it and, after the first answer, "1/34 · 100% correct" (B70).
  A long name wraps onto a second line. Home's box looks the same as before.
- [ ] B64, score page: the quiz name is in the same blue box, with no brown.
- [ ] B63, question sets: the first heading is "Question sets on this phone".
- [ ] B62, home and subject screens: the green "rs7 Bridge Quiz" bar is clearly lower, the name
  still centred. On the subject screen the white back arrow returns to home. On the phone, the
  strip behind the clock is green and the name is not hidden under it.
- [ ] B61: tap a subject. The bar is dark green with "rs7 Bridge Quiz" and a white back arrow; the
  green box is headed with the subject's name, styled as the author names on home, with its
  quizzes as yellow rows below. On the phone, the clock and battery icons are white here too.
- [ ] B59, home: author names are a clear dark green, bold, a little larger (16) than the
  subject titles (14, B60).
- [ ] B58, every screen: the same font everywhere (Source Sans 3), top bars included; headings and
  buttons still bold. Suit symbols look as before. App opens normally after closing it fully.
- [ ] B60: subject titles (home) and quiz names (subject screen) are bold italic and small, and
  still easy to read on the phone.
- [ ] B55, question sets: the set in use is light blue with a blue outline, like home's box; the
  others are white with the same outline. All text is black; "In use" is grey, the other buttons
  blue. "Show available sets" lists the published sets in the same white boxes.
- [ ] B53: home's author boxes and the quizzes' box on the subject screen have a dark green outline, as
  thick as the question set box's blue one.
- [ ] B65 / B66, home: the box reads "Subjects: International", "Subjects:" small and plain (B67) and
  the name large and bold, with "Change" a small blue button
  right after it, about as high as the letters, its text not cut off, and with the levels on the line below. Tapping anywhere on the box opens Question sets.
- [ ] B46, home: each author has their own pale green box holding the name (bold, no line) and their
  subjects, with a small gap between boxes.
- [ ] B49 / B56, home: subject rows are butter yellow with no ›, the name starting at the left edge. Subject
  screen: quiz rows are butter yellow in one pale green box, no ▶ (B51). On both, names and counts are
  black (B50); names fit or end in "…". A quiz already answered
  shows its badge, e.g. "28/34 (82%)", on white.
- [ ] B42, home: the question set box is light blue with a blue border (B48); "International" is
  black and bold, with the levels below in black. NZB Beginners and the
  other set names fit beside the button.
- [ ] B39, quiz: light green bidding, hands and question
  panels; question in red. Right: "Correct" in green. Wrong: "Incorrect —
  the answer is …" in red. Help is a light blue box headed "💡 Help"; Next is blue.
- [ ] Build the test APK and install it on the phone, alongside the Play copy (first build: say
  yes when EAS offers to create a keystore for the new package):
  npm run build:android:test
- [ ] The phone shows two apps, "rs7 Bridge Quiz" and "rs7 Bridge Quiz (test)". The test app
  shows no update banner. Run the checks below in the test app.
- [ ] Home screen shows the header "International / Intermediate, Advanced" with "Change ›",
  then author headings A–Z: Andrew Robson, Gavin Wolpert (Multi Landy, 2/1), Mark Hugger
  (Lebensohl, "5 quizzes · 25 questions"), Pete Hollands (6 subjects, starting with Bergen
  Raises). The NZB sets show one heading, "NZ Bridge".
- [ ] Question sets: scroll to the bottom. "Show available sets" (and the set rows after it)
  sits above the Samsung buttons and can be tapped. Same on a long quiz question: Next clears
  the buttons.
- [ ] Tap Lebensohl: the box is headed "Lebensohl" and 5 quizzes are listed, each
  on one line (long names end in "…"). Tap Part 1: the quiz starts. "Back to quizzes" at the
  end, or the back arrow, returns to the Lebensohl list, and back again to the subjects.
- [ ] Tap Bergen Raises: its screen lists the single quiz "Bergen Raises", 34 questions.
- [ ] Gavin Wolpert 2/1 → "Lesson 2 Major Suit Fits, Control Bidding, Serious 3NT" fits on one
  line or ends in "…" (no second line).
- [ ] B18 (needs a new test build): on question 1, only "1/y" shows. Answer it
  right: "· 100% correct" appears right after it. On question 2 it still shows
  100%; answer wrong and it changes to "50% correct".
- [ ] B30: answer 3 questions of a quiz, then go back. Its row on the subject screen now
  starts with a badge, e.g. "2/3 (67%)" in amber, then "· 34 questions"; the home subject row
  ends "· 1/5 done". Finish another quiz: its badge shows e.g. "9/10 (90%)" in green, and
  home shows "2/5 done".
- [ ] B30: close the app fully, reopen: the badges and "done" counts are still there. Start a
  quiz with a result and answer one question: its badge changes to the new run ("1/1 …").
- [ ] B29: finish a short quiz. The quiz name is in a blue box (B64); below it
  a large "7/10", then "70%" on its own line in amber, then a small "correct". Check the colours
  by score: 80% or more green (e.g. 4/5), 50–79% amber, below 50% red (e.g. 1/3).
- [ ] Open "Multi Landy" and confirm it says "1/84". Answer a few, then check the
  feedback and score still work.
- [ ] Tap "Change ›". Under "Question sets on this phone", International shows "Built in · 19 quizzes · 368
  questions", "Exported 18 Dec 2026" and a greyed "In use".
- [ ] Turn on flight mode, tap "Show available sets", and confirm a clear "could not be
  downloaded" message with no crash. Turn flight mode off.
- [ ] Tap "Show available sets". Confirm 4 rows: International shows "Downloaded"; NZB
  Beginners, Improvers and Intermediate show "Download".
- [ ] B28: download NZB Beginners, then NZB Improvers, without leaving the screen. Both appear
  under "On this phone" with a "Use" button; International stays "In use". Tap "Use" on NZB
  Beginners: the app goes straight back to the home screen, which lists its 4 lessons as
  subjects (e.g. "NZB Beginners Lesson 01 / 1 quiz · 48
  questions"); tapping one lists its quiz "BEG 01 Introduction Questions".
- [ ] Open an NZB quiz and confirm its title is the reference name (e.g. "BEG 01 Introduction
  Questions") and the questions show.
- [ ] Open an International question in Gavin Wolpert 2/1 (e.g. Lesson 1) and answer it: the
  Help box shows a plain heading line, with no `<span` text.
- [ ] Close the app fully and reopen it. NZB Beginners should still be the active set.
- [ ] On Question sets, tap "Use" on International: the app returns to the home screen at once,
  showing International (no Back press needed).
- [ ] Delete NZB Beginners (confirm the dialog). It disappears, and if it was in use the app
  falls back to International.
- [ ] Store-build check (when you next build `npm run build:android:store`): no update banner,
  and nothing goes online until "Show available sets" is tapped.
