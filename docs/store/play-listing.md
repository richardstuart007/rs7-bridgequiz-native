# rs7 Bridge Quiz — Google Play listing and Play Console answers

Draft 2026-12-17. Paste into Play Console. Placeholders in [brackets].

## Create app
- App name: **rs7 Bridge Quiz**
- Package: `com.richardstuart007.rs7bridgequiznative`
- Default language: English (United Kingdom) — or English (United States)
- App or game: **App**
- Free or paid: **Free** (permanent)
- Declarations: tick Developer Program Policies and US export laws

## Store listing

**Short description** (max 80 characters — this is 68):

> Bridge bidding quizzes with instant answers. Free, offline and no ads.

**Full description** (max 4000 characters):

> Practise your contract bridge bidding with short quizzes on popular conventions.
>
> Each question shows the hands and the auction so far. Choose your bid and you'll see straight
> away whether you were right, and what the correct answer is. At the end of each quiz you get
> your score, and you can try again as often as you like.
>
> Quizzes include:
> • Two Way Checkback
> • Bergen Raises
> • Redoubles
> • Cue Bids: 1st and 2nd Round Controls
> • Michaels Cue Bid
> • Quantitative 4NT
> • Lebensohl, in five parts: the 2NT relay, direct bids at the 2 level, Cuebid Stayman, game
>   auctions without majors, and the negative double
>
> rs7 Bridge Quiz is completely free:
> • No ads
> • No account or sign-up
> • Works offline — all questions are built in
> • Collects no data
>
> More quizzes will be added in future updates.

- App category: **Education** (alternative: Games › Card)
- Tags: Education, Card games / Bridge (choose from Google's list)
- Contact email: richardstuart007@hotmail.com (shown publicly)
- Website: optional — leave blank
- Privacy policy URL: [URL of the rs7-dashboard page made from `docs/store/privacy-policy.md`]

**Graphics**
- App icon: 512 × 512 PNG — [to make, with the real icon]
- Feature graphic: 1024 × 500 PNG/JPG — [to make]
- Phone screenshots: 2–8, taken on the Android phone (quiz list, a question with hands and
  auction, the answer feedback, the score summary)

## App content (Policy › App content)

| Section | Answer |
|---|---|
| Privacy policy | the URL above |
| App access | All functionality is available without special access |
| Ads | No, my app does not contain ads |
| Content rating | Fill in the IARC questionnaire: category **Reference, News or Educational** (or "All other app types"); answer **No** to violence, sexual content, language, controlled substances, gambling (bridge quizzes are not gambling — no wagering or prizes), user interaction/communication, sharing location, digital purchases. Expected rating: Everyone / PEGI 3 |
| Target audience | **13–15, 16–17 and 18+** (not under 13 — avoids the Families policy). "Could the app unintentionally appeal to children?" — No |
| News app | No |
| COVID-19 contact tracing / status | No |
| Data safety | Does the app collect or share any required user data types? **No** → no data collected, no data shared. (The store build makes no network request.) |
| Government app | No |
| Financial features | None |
| Health | None |

## Testing tracks
1. **Internal testing** — add yourself as a tester (email list), upload the first `.aab`, open
   the opt-in link on the phone. Uninstall the rs7 Bridge Quiz GitHub APK first, if installed
   (same package, different signing key). Store builds use the `production` profile of the
   EAS project richardstuart007-team/rs7-bridgequiz-native.
2. **Closed testing** — 12+ testers (aim for 15), Google account emails, opted in and installed
   for 14 consecutive days. Then Dashboard › Apply for production.
3. **Production** — after approval, create a production release with the same build.
