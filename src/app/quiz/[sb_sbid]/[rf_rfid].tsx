//==============================================================================================
//  1) DESCRIPTION
//    QuizScreen — runs one quiz of the active question set, one question at a time: a BlueBox
//    with the quiz's name and the progress line, then the bidding, hands, the question and its
//    shuffled answers. Once an answer is picked it shows right / wrong, the correct answer and
//    any help text, then Next. From the first answer the progress line also shows the running
//    score ("2/40 · 50% correct"). After the last question it shows the score card ("7/10", "70%")
//    with Try again / Back to quizzes.
//
//    Parameters:
//      sb_sbid (route param) — the quiz's subject, from the quiz list
//      rf_rfid (route param) — the quiz's video, or 0 for a whole-subject quiz
//
//  2) NOTES
//    After every answer the quiz's result so far (right, answered, total) is saved on the phone
//    under its rf_rfid (useQuizResults), replacing the previous result — so a quiz left
//    part-way keeps what was done, and the lists show it. A whole-subject quiz (rf_rfid 0) is
//    not saved. Everything else is held in memory only. Questions stay in file order (never
//    shuffled); only each question's answers are shuffled.
//    The shuffle for every question is made once when the quiz starts (and again on Try
//    again) so the order does not change while a question is on screen.
//
//  3) CHANGE HISTORY
//    2026-10-25 — one quiz per video: route param rf_rfid (was sb_sbid), title rf_desc
//    2026-12-18 — route quiz/[sb_sbid]/[rf_rfid]; the quiz comes from the active question set
//                 (findQuiz), titled rf_desc or, for a whole-subject quiz, sb_title
//    2026-12-19 — running percentage correct on the progress line, from the first answer
//    2026-12-20 — questions are QuizQuestion (no-answer questions are skipped upstream); page
//                 is ScreenScroll (room for the phone's navigation bar)
//    2026-12-20 — result saved after every answer (last result per quiz)
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-20 — quiz name and progress line in a BlueBox; the top bar is the app's AppBar
//    2026-12-20 — progress line "2/40 · 50% correct" (was "Question 2 of 40", score at the right)
//==============================================================================================

import { useRef, useState } from 'react'
import { StyleSheet, Text, type ScrollViewInstance } from 'react-native'
import { router, Stack, useLocalSearchParams } from 'expo-router'

import BlueBox from '@/components/BlueBox'
import QuizBidding from '@/components/QuizBidding'
import QuizChoices, { type QuizChoice } from '@/components/QuizChoices'
import QuizFeedback from '@/components/QuizFeedback'
import QuizHands from '@/components/QuizHands'
import QuizSummary from '@/components/QuizSummary'
import ScreenScroll from '@/components/ScreenScroll'
import { findQuiz, percentCorrect } from '@/quizData'
import { useQuestionSets } from '@/questionSetContext'
import { useQuizResults } from '@/quizResultContext'
import { APP_FONTS } from '@/constants'
import type { QuizQuestion } from '@/types'

export default function QuizScreen() {
  const params = useLocalSearchParams<{ sb_sbid: string; rf_rfid: string }>()
  const sb_sbid = Number(params.sb_sbid)
  const rf_rfid = Number(params.rf_rfid)
  const { activeSet } = useQuestionSets()
  const { saveResult } = useQuizResults()
  const quiz = findQuiz(activeSet.data, sb_sbid, rf_rfid)
  const questions = quiz?.questions ?? []

  const [index, setIndex] = useState(0)
  const [pickedIndex, setPickedIndex] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [isFinished, setIsFinished] = useState(false)
  const [choiceOrders, setChoiceOrders] = useState<QuizChoice[][]>(() => shuffledChoiceOrders(questions))

  const scrollRef = useRef<ScrollViewInstance>(null)

  //----------------------------------------------------------------------------------------------
  //  handlePick — records the picked answer (once per question), counts it if correct, and
  //               saves the quiz's result so far
  //  Params:  qq_ansIndex — the picked answer's position in qq_ans (0 = correct)
  //----------------------------------------------------------------------------------------------
  function handlePick(qq_ansIndex: number): void {
    if (pickedIndex !== null) return
    const isRight = qq_ansIndex === 0
    const nextCorrectCount = isRight ? correctCount + 1 : correctCount
    setPickedIndex(qq_ansIndex)
    setCorrectCount(nextCorrectCount)
    if (rf_rfid !== 0) {
      saveResult(rf_rfid, {
        correctCount: nextCorrectCount,
        answeredCount: index + 1,
        total: questions.length,
        date: new Date().toISOString()
      })
    }
  }

  //----------------------------------------------------------------------------------------------
  //  handleNext — moves to the next question, or to the score after the last one
  //----------------------------------------------------------------------------------------------
  function handleNext(): void {
    const nextIndex = index + 1
    if (nextIndex >= questions.length) {
      setIsFinished(true)
      return
    }
    setIndex(nextIndex)
    setPickedIndex(null)
    scrollRef.current?.scrollTo({ y: 0, animated: false })
  }

  //----------------------------------------------------------------------------------------------
  //  handleRetry — starts the same quiz again from the first question, answers reshuffled
  //----------------------------------------------------------------------------------------------
  function handleRetry(): void {
    setIndex(0)
    setPickedIndex(null)
    setCorrectCount(0)
    setIsFinished(false)
    setChoiceOrders(shuffledChoiceOrders(questions))
  }

  const title = quiz?.title ?? ''
  const question = questions[index] ?? null
  const hasQuestions = quiz !== null && question !== null
  const showNoQuestions = !hasQuestions
  const showSummary = hasQuestions && isFinished
  const showQuestion = hasQuestions && !isFinished
  const isAnswered = pickedIndex !== null
  const showFeedback = showQuestion && isAnswered
  //
  //  Running score: the questions before this one, plus this one once it is answered
  //
  const answeredCount = isAnswered ? index + 1 : index
  const showScore = answeredCount > 0
  const scoreText = showScore ? ` · ${percentCorrect(correctCount, answeredCount)}% correct` : ''
  const progressText = `${index + 1}/${questions.length}${scoreText}`
  const choices = choiceOrders[index] ?? []
  const qq_detail = question?.qq_detail ?? ''
  const correctAnswer = question?.qq_ans[0] ?? ''
  const qq_help = question?.qq_help ?? null
  const isCorrect = pickedIndex === 0
  const isLastQuestion = index === questions.length - 1
  const nextLabel = isLastQuestion ? 'See score' : 'Next'

  return (
    <ScreenScroll ref={scrollRef}>
      <Stack.Screen options={{ title }} />
      {showNoQuestions && <Text style={styles.message}>This quiz has no questions.</Text>}
      {showSummary && (
        <QuizSummary
          title={title}
          correctCount={correctCount}
          total={questions.length}
          onRetry={handleRetry}
          onBack={goBack}
        />
      )}
      {showQuestion && question && (
        <>
          <BlueBox title={title} detail={progressText} />
          <QuizBidding question={question} />
          <QuizHands question={question} />
          <QuizChoices qq_detail={qq_detail} choices={choices} pickedIndex={pickedIndex} onPick={handlePick} />
        </>
      )}
      {showFeedback && (
        <QuizFeedback
          isCorrect={isCorrect}
          correctAnswer={correctAnswer}
          qq_help={qq_help}
          nextLabel={nextLabel}
          onNext={handleNext}
        />
      )}
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  shuffledChoiceOrders — a shuffled answer order for every question of the quiz
//  Params:  questions — the quiz's questions
//  Returns: one QuizChoice list per question, each answer keeping its qq_ans position
//----------------------------------------------------------------------------------------------
function shuffledChoiceOrders(questions: QuizQuestion[]): QuizChoice[][] {
  const orders = questions.map(question =>
    shuffle(question.qq_ans.map((text, qq_ansIndex) => ({ qq_ansIndex, text })))
  )
  return orders
}

//----------------------------------------------------------------------------------------------
//  shuffle — a randomly re-ordered copy of a list (Fisher–Yates, as the web's shuffleArray)
//  Params:  list — the items
//  Returns: a new list; the original is unchanged
//----------------------------------------------------------------------------------------------
function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = copy[i]
    copy[i] = copy[j]
    copy[j] = swap
  }
  return copy
}

//----------------------------------------------------------------------------------------------
//  goBack — returns to the quiz list
//----------------------------------------------------------------------------------------------
function goBack(): void {
  router.back()
}

const styles = StyleSheet.create({
  message: { fontFamily: APP_FONTS.regular, fontSize: 16, textAlign: 'center', marginTop: 24 }
})
