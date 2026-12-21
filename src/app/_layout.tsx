//==============================================================================================
//  1) DESCRIPTION
//    RootLayout — the app's navigator: a stack of the subject list (index), a Subject's quiz
//    list, the Quiz, the Question sets screen and the Update help screen, inside
//    QuestionSetProvider (every screen shares the active question set) and QuizResultProvider
//    (every screen shares the saved quiz results). Every screen has the same top bar: AppBar, the
//    app name in white on dark emerald green; in the test build "(test)" follows the name and the
//    bar is dark red.
//
//  2) NOTES
//    AppBar always shows the app name; the screens' own titles below are only seen as the
//    browser tab's title on web. The phone's clock / battery icons are white, to read on green.
//
//    The app's font (APP_FONTS) is bundled. Nothing is drawn until it is loaded; if loading fails
//    the app carries on with the phone's own font.
//
//  3) CHANGE HISTORY
//    2026-10-25 — quiz route is quiz/[rf_rfid] (one quiz per video; was quiz/[sb_sbid])
//    2026-12-18 — QuestionSetProvider; quiz route is quiz/[sb_sbid]/[rf_rfid] (rf_rfid 0 =
//                 whole-subject quiz); Question sets screen added
//    2026-12-19 — subject/[sb_sbid] added (home lists subjects)
//    2026-12-20 — QuizResultProvider
//    2026-12-20 — home's top bar dark emerald green, app name white and centred
//    2026-12-20 — loads the app's font, Source Sans 3; top-bar titles use it
//    2026-12-20 — AppBar on every screen: our own bar, lower than the standard one; white status
//                 icons set once with StatusBar
//    2026-12-21 — test build: the app name ends in "(test)"
//==============================================================================================

import { SourceSans3_400Regular } from '@expo-google-fonts/source-sans-3/400Regular'
import { SourceSans3_700Bold } from '@expo-google-fonts/source-sans-3/700Bold'
import { SourceSans3_700Bold_Italic } from '@expo-google-fonts/source-sans-3/700Bold_Italic'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import AppBar from '@/components/AppBar'
import { QuestionSetProvider } from '@/questionSetContext'
import { QuizResultProvider } from '@/quizResultContext'
import { TEST_BUILD } from '@/constants'

const APP_NAME = TEST_BUILD ? 'rs7 Bridge Quiz (test)' : 'rs7 Bridge Quiz'

const SCREEN_OPTIONS = { header: renderAppBar }

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    SourceSans3_400Regular,
    SourceSans3_700Bold,
    SourceSans3_700Bold_Italic
  })
  const isWaitingForFonts = !fontsLoaded && fontsError === null

  if (isWaitingForFonts) return null

  return (
    <QuestionSetProvider>
      <QuizResultProvider>
        <StatusBar style='light' />
        <Stack screenOptions={SCREEN_OPTIONS}>
          <Stack.Screen name='index' options={{ title: APP_NAME }} />
          <Stack.Screen name='subject/[sb_sbid]' options={{ title: APP_NAME }} />
          <Stack.Screen name='quiz/[sb_sbid]/[rf_rfid]' options={{ title: '' }} />
          <Stack.Screen name='sets' options={{ title: 'Question sets' }} />
          <Stack.Screen name='update' options={{ title: 'Update rs7 Bridge Quiz' }} />
        </Stack>
      </QuizResultProvider>
    </QuestionSetProvider>
  )
}

//----------------------------------------------------------------------------------------------
//  renderAppBar — every screen's top bar
//  Params:  back — set by the navigator when there is a screen to go back to
//----------------------------------------------------------------------------------------------
function renderAppBar({ back }: { back?: object }) {
  const showBack = back !== undefined
  return <AppBar title={APP_NAME} showBack={showBack} />
}
