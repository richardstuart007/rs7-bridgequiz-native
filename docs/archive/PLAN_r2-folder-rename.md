# Question sets read from the R2 folder rs7-bridge-quiz

## Title
Question sets: R2 folder renamed from quizsets to rs7-bridge-quiz

## Plan
- [x] Check the new R2 folder holds the list file and every set file it names, identical to `quizsets/`
- [x] `src/constants.ts`: `QUESTIONSET_BASE_URL` ends in `/rs7-bridge-quiz/` instead of `/quizsets/`
- [x] `npx tsc --noEmit`

Not changed: `QUESTIONSET_FOLDER` (`quizsets`) in `src/questionSetStore.ts`. That is the app's own
folder on the phone; renaming it would lose the sets already downloaded.

`quizsets/` stays on R2 (deleted and put back by the user on 2026-12-25), because app versions up to
1.1.2 read it. Until every phone has the new version, each new export is copied by hand from the PC
to both folders; after that the user deletes `quizsets/`.

## Changes
### src/constants.ts
- `QUESTIONSET_BASE_URL` points to the `rs7-bridge-quiz/` folder in the same R2 bucket; change
  history entry added

## Testing
- [ ] Question sets → "Show available sets": International, NZB Beginners, NZB Improvers and NZB Intermediate are listed
- [ ] Download (or Update) a set, tap Use, and open one of its quizzes
- [ ] On a phone that already had downloaded sets: they are still listed, and saved results still show
