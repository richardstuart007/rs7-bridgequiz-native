//==============================================================================================
//  1) DESCRIPTION
//    The project's single constants file — every tunable value.
//
//    ANDROID_APK_URL   — fixed public download of the newest Android release (GitHub "latest"
//                        release asset) — never change
//    GITHUB_LATEST_RELEASE_URL — GitHub API address of the newest release, read by the
//                        update banner to learn the latest version
//    STORE_BUILD       — true in Google Play / App Store builds (eas.json `production` profile
//                        sets EXPO_PUBLIC_DISTRIBUTION='store'); store builds skip the GitHub
//                        version check and update banner. False in the GitHub APK build
//    TEST_BUILD        — true when running locally from the PC (__DEV__, always false in a built
//                        app) and in the test build (eas.json `test` profile sets
//                        EXPO_PUBLIC_DISTRIBUTION='test'; app.config.ts gives it its own
//                        package so it installs alongside the real app); also skips the banner
//    APP_BAR_COLOR     — dark emerald green: the top bar with the app name, and
//                        ListBox's outline
//    APP_BAR_TEST_COLOR — dark red: the top bar in the test build (TEST_BUILD), so it can't be
//                        mistaken for the real app
//    AUTHOR_COLOR      — clearer dark green: author and subject names heading a ListBox
//    APP_BAR_HEIGHT    — height of that top bar (AppBar), not counting the phone's status strip;
//                        also the size of its back arrow's tap area
//    APP_PALE_COLOR    — pale green: ListBox's background
//    ROW_COLOR         — butter yellow: the subject / quiz rows in a ListBox (text is black)
//    APP_FONTS         — the app's own font, Source Sans 3, loaded in _layout.tsx: regular, bold
//                        and bold italic. One family per style, so never combine them with fontWeight or
//                        fontStyle. Suit symbols keep the phone's font
//    AUTHOR_UNKNOWN    — author heading of subjects with no author (wh_title null)
//    SET_BOX_COLOR     — light blue: BlueBox (question set on home, quiz name) and the set in use on
//                        the Question sets screen (text on it is black)
//    SET_BUTTON_COLOR  — blue: BlueBox's and question sets' outline and buttons
//
//    Question sets (downloaded from Cloudflare R2, published by rs7-bridgeschool):
//    QUESTIONSET_BASE_URL      — folder holding the list file and the set files. r2.dev is
//                                rate-limited: a custom domain comes before production, and
//                                only this value changes
//    QUESTIONSET_LIST_FILENAME — the list file (a texp_set array, one row per set); set file
//                                names always come from its exp_filename, never from here
//    QUESTIONSET_FETCH_TIMEOUT_MS — give up on a download after this long
//    QUESTIONSET_MAXBYTES      — largest set file accepted (3 MB)
//    QUESTIONSET_EXP_VERSION   — the file-format version this app reads (texp_set.exp_version)
//    QUESTIONSET_BUILTIN_ID    — id of the bundled set (src/data/quiz.json)
//
//    Score page (QuizSummary) colour bands for the percentage correct:
//    SCORE_GOOD_PERCENT — this or above is green
//    SCORE_FAIR_PERCENT — this or above (below SCORE_GOOD_PERCENT) is amber; below it is red
//    SCORE_COLOR_GOOD / _FAIR / _POOR — the three band colours (score card, quiz rows)
//
//  3) CHANGE HISTORY
//    2026-10-25 — RFID_ORDER replaces SBID_ORDER: one quiz per video, so Lebensohl's 5 parts
//                 are listed separately
//    2026-11-29 — STORE_BUILD added for the app-store builds
//    2026-12-18 — QUIZ_MAXQUESTIONS removed (every question is shown) and RFID_ORDER removed
//                 (quiz order comes from the set file); QUESTIONSET_* constants added
//    2026-12-19 — TEST_BUILD added for the test build
//    2026-12-20 — SCORE_GOOD_PERCENT (80) and SCORE_FAIR_PERCENT (50) added for the score page
//    2026-12-20 — SCORE_COLOR_* moved here from QuizSummary
//    2026-12-20 — APP_BAR_COLOR, APP_PALE_COLOR and ROW_COLOR added;
//                 SET_BOX_COLOR and SET_BUTTON_COLOR added;
//                 AUTHOR_UNKNOWN moved here from the home screen; APP_FONTS and
//                 AUTHOR_COLOR added; APP_BAR_HEIGHT added; QUIZ_COLOR removed
//    2026-12-21 — APP_BAR_TEST_COLOR added; TEST_BUILD is also true when running locally
//    2026-12-25 — QUESTIONSET_BASE_URL: R2 folder renamed from quizsets to rs7-bridge-quiz
//==============================================================================================

export const ANDROID_APK_URL =
  'https://github.com/richardstuart007/rs7-bridgequiz-native/releases/latest/download/rs7BridgeQuiz.apk'

export const GITHUB_LATEST_RELEASE_URL =
  'https://api.github.com/repos/richardstuart007/rs7-bridgequiz-native/releases/latest'

export const STORE_BUILD = process.env.EXPO_PUBLIC_DISTRIBUTION === 'store'

export const TEST_BUILD = __DEV__ || process.env.EXPO_PUBLIC_DISTRIBUTION === 'test'

export const APP_BAR_COLOR = '#1F4D3A'
export const APP_BAR_TEST_COLOR = '#8B1E1E'
export const APP_BAR_HEIGHT = 44
export const AUTHOR_COLOR = '#166534'
export const APP_PALE_COLOR = '#E3EDE6'
export const ROW_COLOR = '#FFF4CC'

export const APP_FONTS = {
  regular: 'SourceSans3_400Regular',
  bold: 'SourceSans3_700Bold',
  boldItalic: 'SourceSans3_700Bold_Italic'
} as const

export const AUTHOR_UNKNOWN = 'Unknown author'

export const SET_BOX_COLOR = '#BFDBFE'
export const SET_BUTTON_COLOR = '#1d4ed8'

export const QUESTIONSET_BASE_URL = 'https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/rs7-bridge-quiz/'

export const QUESTIONSET_LIST_FILENAME = 'rs7-bridgeschool-sets.json'

export const QUESTIONSET_FETCH_TIMEOUT_MS = 15000

export const QUESTIONSET_MAXBYTES = 3 * 1024 * 1024

export const QUESTIONSET_EXP_VERSION = 3

export const QUESTIONSET_BUILTIN_ID = 'builtin'

export const SCORE_GOOD_PERCENT = 80

export const SCORE_FAIR_PERCENT = 50

export const SCORE_COLOR_GOOD = '#15803d'
export const SCORE_COLOR_FAIR = '#b45309'
export const SCORE_COLOR_POOR = '#b91c1c'
