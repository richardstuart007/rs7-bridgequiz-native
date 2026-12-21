//==============================================================================================
//  1) DESCRIPTION
//    QuizzesScreen — the app's home screen: a header naming the active question set (tap it
//    to open Question sets), then the set's subjects grouped by author: an author heading
//    (A–Z; "Unknown author" last), then one ListRow per subject in quiz order, with its quiz
//    and question counts and, once any of its quizzes has been played, its score so far (the
//    saved results added up, e.g. "18/22 82%"). Tapping a subject opens its Subject screen (its quizzes). Below the
//    list, the installed app version; on Android, an update banner above the list when a newer
//    release exists.
//
//  2) NOTES
//    The newer-release check runs once when the screen first mounts (Android GitHub APK only —
//    never in store builds, which the store updates); any failure simply means no banner.
//
//  3) CHANGE HISTORY
//    2026-10-25 — one row per video (was per subject), so Lebensohl's 5 parts are listed
//                 separately; renamed SubjectsScreen → QuizzesScreen
//    2026-11-29 — no release check or update banner in store builds (STORE_BUILD)
//    2026-12-18 — lists the active question set's quizzes; header with the set's name opens
//                 Question sets; quiz route quiz/[sb_sbid]/[rf_rfid]
//    2026-12-19 — no release check or update banner in the test build (TEST_BUILD)
//    2026-12-19 — lists subjects (was quizzes); a subject opens subject/[sb_sbid]
//    2026-12-20 — subjects grouped under author headings (wh_title); page is ScreenScroll
//    2026-12-20 — a subject row adds "2/5 done" once any of its quizzes has a saved result
//    2026-12-20 — question set box is a BlueBox, "Subjects: International" with a Change
//                 button after it
//    2026-12-20 — each author in a ListBox with their subjects; author name dark green, bold
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-21 — a subject row shows its score so far (was "2/5 done")
//==============================================================================================

import { useEffect, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text } from 'react-native'
import { router } from 'expo-router'

import BlueBox from '@/components/BlueBox'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import ScreenScroll from '@/components/ScreenScroll'
import UpdateBanner from '@/components/UpdateBanner'
import { appVersion, isNewerVersion, latestReleaseVersion } from '@/appVersion'
import { useQuestionSets } from '@/questionSetContext'
import { useQuizResults } from '@/quizResultContext'
import { subjectDetail, subjectResult } from '@/quizData'
import { APP_FONTS, AUTHOR_UNKNOWN, STORE_BUILD, TEST_BUILD } from '@/constants'

export default function QuizzesScreen() {
  const [latestVersion, setLatestVersion] = useState<string | null>(null)

  const { activeSet, authors } = useQuestionSets()
  const { results } = useQuizResults()

  useEffect(() => {
    async function checkForUpdate() {
      if (Platform.OS !== 'android' || STORE_BUILD || TEST_BUILD) return
      const version = await latestReleaseVersion()
      setLatestVersion(version)
    }
    checkForUpdate()
  }, [])

  const installedVersion = appVersion()
  const showUpdateBanner = latestVersion !== null && isNewerVersion(latestVersion, installedVersion)
  const bannerVersion = latestVersion ?? ''
  const versionText = `rs7 Bridge Quiz v${installedVersion}`
  const exp_title = activeSet.data.texp_set.exp_title
  const levelText = activeSet.data.texp_set.sb_level.join(', ')
  const authorGroups = authors.map(author => ({
    key: author.wh_title ?? AUTHOR_UNKNOWN,
    heading: author.wh_title ?? AUTHOR_UNKNOWN,
    subjectRows: author.subjects.map(subject => ({
      subject,
      detail: subjectDetail(subject),
      result: subjectResult(subject, results)
    }))
  }))

  return (
    <ScreenScroll gap={12}>
      {showUpdateBanner && <UpdateBanner latestVersion={bannerVersion} onPress={openUpdate} />}
      <Pressable onPress={openSets} accessibilityRole='button'>
        <BlueBox label='Subjects:' title={exp_title} buttonLabel='Change' detail={levelText} />
      </Pressable>
      {authorGroups.map(group => (
        <ListBox key={group.key} heading={group.heading}>
          {group.subjectRows.map(row => (
            <ListRow
              key={row.subject.sb_sbid}
              title={row.subject.sb_title}
              detail={row.detail}
              result={row.result}
              onPress={() => openSubject(row.subject.sb_sbid)}
            />
          ))}
        </ListBox>
      ))}
      <Text style={styles.version}>{versionText}</Text>
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  openSubject — navigates to one subject's quiz list
//  Params:  sb_sbid — the subject
//----------------------------------------------------------------------------------------------
function openSubject(sb_sbid: number): void {
  router.push({ pathname: '/subject/[sb_sbid]', params: { sb_sbid: String(sb_sbid) } })
}

//----------------------------------------------------------------------------------------------
//  openSets — navigates to the Question sets screen
//----------------------------------------------------------------------------------------------
function openSets(): void {
  router.push('/sets')
}

//----------------------------------------------------------------------------------------------
//  openUpdate — navigates to the Update help screen
//----------------------------------------------------------------------------------------------
function openUpdate(): void {
  router.push('/update')
}

const styles = StyleSheet.create({
  version: { color: '#9ca3af', fontFamily: APP_FONTS.regular, fontSize: 12, textAlign: 'center', marginTop: 12 }
})
