//==============================================================================================
//  1) DESCRIPTION
//    SubjectScreen — one subject of the active question set: its quizzes (one per reference,
//    rf_desc), each with its question count, always listed even when there is only one.
//    Tapping a quiz opens it. A copy of home one level down: a ListBox headed with
//    the subject's name (sb_title) in place of the author, its quizzes in place of the subjects.
//
//    Parameters:
//      sb_sbid (route param) — the subject, from the home screen's subject list
//
//  2) NOTES
//    A subject with no references (questions with qq_rfid 0) has one whole-subject quiz,
//    titled sb_title, listed here as its single row. If the subject is not in the active set
//    (e.g. the set was changed meanwhile) a short message is shown instead.
//
//  3) CHANGE HISTORY
//    2026-12-19 — new: home lists subjects; this screen lists a subject's quizzes
//    2026-12-20 — page is ScreenScroll (room for the phone's navigation bar)
//    2026-12-20 — quiz rows lead with the quiz's last saved result, e.g. "28/34 (82%)", in the
//                 score-band colour
//    2026-12-20 — quiz rows sit in a ListBox, as the subjects on home; no ▶
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-20 — subject name heads the ListBox; the top bar is home's (_layout.tsx)
//    2026-12-21 — the result ends the questions line, without brackets: "28/34 82%"
//                 (rowResult replaced by quizData's resultBadge)
//==============================================================================================

import { StyleSheet, Text } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'

import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import ScreenScroll from '@/components/ScreenScroll'
import { countLabel, findSubject, resultBadge } from '@/quizData'
import { useQuestionSets } from '@/questionSetContext'
import { useQuizResults } from '@/quizResultContext'
import { APP_FONTS } from '@/constants'

export default function SubjectScreen() {
  const params = useLocalSearchParams<{ sb_sbid: string }>()
  const sb_sbid = Number(params.sb_sbid)
  const { activeSet } = useQuestionSets()
  const { results } = useQuizResults()
  const subject = findSubject(activeSet.data, sb_sbid)

  const sb_title = subject?.sb_title ?? ''
  const showNotFound = subject === null
  const showQuizzes = subject !== null
  const quizRows = (subject?.quizzes ?? []).map(quiz => ({
    quiz,
    detail: countLabel(quiz.questions.length, 'question', 'questions'),
    result: resultBadge(
      results[String(quiz.rf_rfid)]?.correctCount ?? 0,
      results[String(quiz.rf_rfid)]?.answeredCount ?? 0
    )
  }))

  return (
    <ScreenScroll gap={12}>
      {showNotFound && <Text style={styles.message}>This subject is not in the current question set.</Text>}
      {showQuizzes && (
        <ListBox heading={sb_title}>
          {quizRows.map(row => (
            <ListRow
              key={row.quiz.rf_rfid}
              title={row.quiz.title}
              detail={row.detail}
              result={row.result}
              onPress={() => openQuiz(row.quiz.sb_sbid, row.quiz.rf_rfid)}
            />
          ))}
        </ListBox>
      )}
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  openQuiz — navigates to one quiz of the active set
//  Params:  sb_sbid — the quiz's subject
//           rf_rfid — the quiz's reference, or 0 for a whole-subject quiz
//----------------------------------------------------------------------------------------------
function openQuiz(sb_sbid: number, rf_rfid: number): void {
  router.push({
    pathname: '/quiz/[sb_sbid]/[rf_rfid]',
    params: { sb_sbid: String(sb_sbid), rf_rfid: String(rf_rfid) }
  })
}

const styles = StyleSheet.create({
  message: { fontFamily: APP_FONTS.regular, fontSize: 16, textAlign: 'center', marginTop: 24 }
})
