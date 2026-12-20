//==============================================================================================
//  1) DESCRIPTION
//    QuizSummary — the end-of-quiz score card: the quiz name in a BlueBox, the score as "7/10",
//    the percentage on its own line coloured by result, then Try again and Back to quizzes
//    buttons.
//
//    Parameters:
//      title        — the quiz name (Quiz.title: rf_desc, or sb_title for a whole subject)
//      correctCount — answers that were right
//      total        — questions in the quiz
//      onRetry      — tap on Try again (same quiz, answers reshuffled)
//      onBack       — tap on Back to quizzes
//
//  3) CHANGE HISTORY
//    2026-10-25 — title is the video name rf_desc (was sb_title); button "Back to quizzes"
//    2026-12-18 — prop rf_desc → title (Quiz.title), as a quiz may be a whole subject
//    2026-12-19 — score shows the percentage too
//    2026-12-20 — restyled: title banner (QUIZ_COLOR), score "7/10", percentage on its own line
//                 coloured green / amber / red (SCORE_GOOD_PERCENT, SCORE_FAIR_PERCENT)
//    2026-12-20 — scoreColor moved to quizData
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-20 — quiz name in a BlueBox (was the brown title banner)
//==============================================================================================

import { Pressable, StyleSheet, Text, View } from 'react-native'

import BlueBox from '@/components/BlueBox'
import { percentCorrect, scoreColor } from '@/quizData'
import { APP_FONTS } from '@/constants'

type Props = {
  title: string
  correctCount: number
  total: number
  onRetry: () => void
  onBack: () => void
}

export default function QuizSummary(props: Props) {
  const { title, correctCount, total, onRetry, onBack } = props

  const scorePercent = percentCorrect(correctCount, total)
  const fractionText = `${correctCount}/${total}`
  const percentText = `${scorePercent}%`
  const percentStyle = [styles.percent, { color: scoreColor(scorePercent) }]

  return (
    <View style={styles.block}>
      <BlueBox title={title} />
      <View style={styles.scoreCard}>
        <Text style={styles.fraction}>{fractionText}</Text>
        <Text style={percentStyle}>{percentText}</Text>
        <Text style={styles.scoreLabel}>correct</Text>
      </View>
      <Pressable onPress={onRetry} style={[styles.button, styles.retryButton]}>
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
      <Pressable onPress={onBack} style={[styles.button, styles.backButton]}>
        <Text style={styles.buttonText}>Back to quizzes</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  block: { gap: 14, alignItems: 'stretch' },
  scoreCard: { alignItems: 'center', paddingVertical: 8 },
  fraction: { fontFamily: APP_FONTS.bold, fontSize: 48, color: '#1f2937' },
  percent: { fontFamily: APP_FONTS.bold, fontSize: 32 },
  scoreLabel: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#6b7280', marginTop: 2 },
  button: { borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  retryButton: { backgroundColor: '#1d4ed8' },
  backButton: { backgroundColor: '#6b7280' },
  buttonText: { color: '#ffffff', fontFamily: APP_FONTS.bold, fontSize: 17 }
})
