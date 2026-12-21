//==============================================================================================
//  1) DESCRIPTION
//    quizData — the quizzes of a question set, derived from its tables.
//
//    Exports:
//      setQuizzes — every quiz of a set, in quiz order
//      findQuiz   — one quiz by (sb_sbid, rf_rfid), or null
//      setSubjects — every subject of a set with its quizzes, in quiz order
//      setAuthors  — the set's subjects grouped by author (authors A–Z)
//      findSubject — one subject by sb_sbid, or null
//      percentCorrect — right answers as a whole-number percentage of those answered
//      scoreColor — the green / amber / red band colour of a percentage
//      resultBadge — the score badge of a list row, e.g. "28/34 82%"
//      subjectResult — a subject's score badge: its quizzes' saved results added up
//      subjectDetail — a subject's counts line (home's rows)
//      countLabel — "1 question" / "5 questions"-style counts for the list rows
//
//  2) NOTES
//    The rule (agreed with rs7-bridgeschool, 2026-12-18):
//      - walk tsb_subject in file order — that is the quiz order;
//      - a subject whose questions have qq_rfid values found in trf_reference gives one quiz
//        per reference, in trf_reference order, titled rf_desc (e.g. Lebensohl's 5 parts);
//      - a subject's unlinked questions — qq_rfid 0, or (as a safeguard, since the export is
//        unchecked) a qq_rfid that is not one of this subject's references — make one quiz,
//        titled sb_title, with rf_rfid 0, listed before the subject's reference quizzes;
//      - a question with no answers (qq_ans null or empty) is skipped.
//    Questions are never re-sorted (the file is in qq_sbid, qq_seq order, and order matters),
//    and every other question is used — there is no cap. A subject or reference with no
//    questions gives no quiz (e.g. NZB "Notes" references, which are study material).
//    Authors (setAuthors): a subject's author is the wh_title of its first reference in
//    trf_reference order; authors are sorted A–Z, a subject with no author goes last under
//    null; subjects keep quiz order within their author.
//
//  3) CHANGE HISTORY
//    2026-10-25 — one quiz per video instead of per subject: orderedSubjects / findSubject /
//                 subjectQuestions replaced by orderedReferences / findReference /
//                 referenceQuestions (keyed by rf_rfid / qq_rfid)
//    2026-12-18 — reads the active question set, not the bundled file: orderedReferences /
//                 findReference / referenceQuestions replaced by setQuizzes / findQuiz;
//                 whole-subject quizzes (qq_rfid 0); RFID_ORDER and the 50-question cap gone
//    2026-12-19 — percentCorrect added (quiz progress line and end score); setSubjects,
//                 findSubject and countLabel added (home lists subjects, then a subject's
//                 quizzes)
//    2026-12-20 — unchecked export: questions with no answers skipped; a qq_rfid that is not
//                 one of the subject's references counts as unlinked (whole-subject quiz);
//                 setAuthors added (home groups subjects by author)
//    2026-12-20 — scoreColor added (moved from QuizSummary; also used by the quiz rows)
//    2026-12-20 — subjectDetail added (moved from the home screen)
//    2026-12-21 — resultBadge and subjectResult added; subjectDetail has no "2/5 done" and no
//                 results parameter
//==============================================================================================

import {
  SCORE_COLOR_FAIR,
  SCORE_COLOR_GOOD,
  SCORE_COLOR_POOR,
  SCORE_FAIR_PERCENT,
  SCORE_GOOD_PERCENT
} from '@/constants'
import type { ListRowResult } from '@/components/ListRow'
import type { Quiz, QuizAuthor, QuizData, QuizQuestion, QuizResults, QuizSubject, table_Questions } from '@/types'

//----------------------------------------------------------------------------------
//  setQuizzes — every quiz of a set, in quiz order
//  Params:  data — the set
//  Returns: the quizzes (see NOTES for the rule)
//----------------------------------------------------------------------------------
export function setQuizzes(data: QuizData): Quiz[] {
  const quizzes: Quiz[] = []
  for (const subject of data.tsb_subject) {
    const subjectQuestions = data.tqq_questions
      .filter(question => question.qq_sbid === subject.sb_sbid)
      .filter(hasAnswers)
    const subjectRfids = new Set(
      data.trf_reference
        .filter(reference => reference.rf_sbid === subject.sb_sbid)
        .map(reference => reference.rf_rfid)
    )
    //
    //  Whole-subject quiz: the subject's unlinked questions (qq_rfid 0, or not one of its
    //  references)
    //
    const wholeQuestions = subjectQuestions.filter(question => !subjectRfids.has(question.qq_rfid))
    if (wholeQuestions.length > 0) {
      quizzes.push({ sb_sbid: subject.sb_sbid, rf_rfid: 0, title: subject.sb_title, questions: wholeQuestions })
    }
    //
    //  One quiz per video of the subject, in trf_reference order
    //
    for (const reference of data.trf_reference) {
      if (reference.rf_sbid !== subject.sb_sbid) continue
      const referenceQuestions = subjectQuestions.filter(question => question.qq_rfid === reference.rf_rfid)
      if (referenceQuestions.length === 0) continue
      quizzes.push({
        sb_sbid: subject.sb_sbid,
        rf_rfid: reference.rf_rfid,
        title: reference.rf_desc,
        questions: referenceQuestions
      })
    }
  }
  return quizzes
}

//----------------------------------------------------------------------------------
//  hasAnswers — whether a question can be asked
//  Params:  question — the question
//  Returns: true when qq_ans has at least one answer
//----------------------------------------------------------------------------------
function hasAnswers(question: table_Questions): question is QuizQuestion {
  const result = question.qq_ans !== null && question.qq_ans.length > 0
  return result
}

//----------------------------------------------------------------------------------
//  findQuiz — one quiz of a set
//  Params:  data    — the set
//           sb_sbid — the quiz's subject
//           rf_rfid — the quiz's video, or 0 for a whole-subject quiz
//  Returns: the quiz, or null when the set has no such quiz
//----------------------------------------------------------------------------------
export function findQuiz(data: QuizData, sb_sbid: number, rf_rfid: number): Quiz | null {
  const quiz = setQuizzes(data).find(q => q.sb_sbid === sb_sbid && q.rf_rfid === rf_rfid) ?? null
  return quiz
}

//----------------------------------------------------------------------------------
//  setSubjects — every subject of a set with its quizzes
//  Params:  data — the set
//  Returns: the subjects in tsb_subject order, each with its quizzes in quiz order; a
//           subject with no quiz (no questions) is left out
//----------------------------------------------------------------------------------
export function setSubjects(data: QuizData): QuizSubject[] {
  const quizzes = setQuizzes(data)
  const subjects: QuizSubject[] = []
  for (const subject of data.tsb_subject) {
    const subjectQuizzes = quizzes.filter(quiz => quiz.sb_sbid === subject.sb_sbid)
    if (subjectQuizzes.length === 0) continue
    subjects.push({ sb_sbid: subject.sb_sbid, sb_title: subject.sb_title, quizzes: subjectQuizzes })
  }
  return subjects
}

//----------------------------------------------------------------------------------
//  setAuthors — the set's subjects grouped by author
//  Params:  data — the set
//  Returns: one entry per author, A–Z, then null (no author) last; each with its subjects
//           in quiz order. A subject's author is its first reference's wh_title
//----------------------------------------------------------------------------------
export function setAuthors(data: QuizData): QuizAuthor[] {
  const authors: QuizAuthor[] = []
  for (const subject of setSubjects(data)) {
    const firstReference = data.trf_reference.find(reference => reference.rf_sbid === subject.sb_sbid)
    const wh_title = firstReference?.wh_title ?? null
    const author = authors.find(a => a.wh_title === wh_title)
    if (author) author.subjects.push(subject)
    else authors.push({ wh_title, subjects: [subject] })
  }
  authors.sort(compareAuthors)
  return authors
}

//----------------------------------------------------------------------------------
//  compareAuthors — sort order of authors: by name A–Z, no author last
//  Params:  a, b — two authors
//  Returns: negative when a comes first, positive when b does, 0 when equal
//----------------------------------------------------------------------------------
function compareAuthors(a: QuizAuthor, b: QuizAuthor): number {
  if (a.wh_title === b.wh_title) return 0
  if (a.wh_title === null) return 1
  if (b.wh_title === null) return -1
  const order = a.wh_title.localeCompare(b.wh_title)
  return order
}

//----------------------------------------------------------------------------------
//  findSubject — one subject of a set
//  Params:  data    — the set
//           sb_sbid — the subject
//  Returns: the subject with its quizzes, or null when the set has no such subject
//----------------------------------------------------------------------------------
export function findSubject(data: QuizData, sb_sbid: number): QuizSubject | null {
  const subject = setSubjects(data).find(s => s.sb_sbid === sb_sbid) ?? null
  return subject
}

//----------------------------------------------------------------------------------
//  percentCorrect — right answers as a percentage of the questions answered
//  Params:  correctCount  — answers that were right
//           answeredCount — questions answered so far (must be more than 0)
//  Returns: the percentage, rounded to a whole number (e.g. 3 of 4 → 75)
//----------------------------------------------------------------------------------
export function percentCorrect(correctCount: number, answeredCount: number): number {
  const percent = Math.round((correctCount / answeredCount) * 100)
  return percent
}

//----------------------------------------------------------------------------------
//  scoreColor — the band colour of a percentage correct
//  Params:  scorePercent — percentage correct, 0–100
//  Returns: SCORE_COLOR_GOOD from SCORE_GOOD_PERCENT, SCORE_COLOR_FAIR from
//           SCORE_FAIR_PERCENT, else SCORE_COLOR_POOR
//----------------------------------------------------------------------------------
export function scoreColor(scorePercent: number): string {
  const color =
    scorePercent >= SCORE_GOOD_PERCENT
      ? SCORE_COLOR_GOOD
      : scorePercent >= SCORE_FAIR_PERCENT
        ? SCORE_COLOR_FAIR
        : SCORE_COLOR_POOR
  return color
}

//----------------------------------------------------------------------------------
//  resultBadge — the score badge of a list row
//  Params:  correctCount  — answers that were right
//           answeredCount — questions answered
//  Returns: e.g. { text: '28/34 82%', color } (right / answered, and the percentage of those
//           answered), or undefined for no badge when nothing has been answered
//----------------------------------------------------------------------------------
export function resultBadge(correctCount: number, answeredCount: number): ListRowResult | undefined {
  if (answeredCount === 0) return undefined
  const percent = percentCorrect(correctCount, answeredCount)
  const badge: ListRowResult = {
    text: `${correctCount}/${answeredCount} ${percent}%`,
    color: scoreColor(percent)
  }
  return badge
}

//----------------------------------------------------------------------------------
//  subjectResult — a subject row's score badge
//  Params:  subject — the subject with its quizzes
//           results — the saved quiz results, keyed by rf_rfid
//  Returns: the badge of the subject's saved results added up, or undefined when none of its
//           quizzes has one (a whole-subject quiz, rf_rfid 0, is never saved)
//----------------------------------------------------------------------------------
export function subjectResult(subject: QuizSubject, results: QuizResults): ListRowResult | undefined {
  let correctCount = 0
  let answeredCount = 0
  for (const quiz of subject.quizzes) {
    const result = results[String(quiz.rf_rfid)]
    if (result === undefined) continue
    correctCount += result.correctCount
    answeredCount += result.answeredCount
  }
  const badge = resultBadge(correctCount, answeredCount)
  return badge
}

//----------------------------------------------------------------------------------
//  subjectDetail — a subject row's detail line
//  Params:  subject — the subject with its quizzes
//  Returns: e.g. '5 quizzes · 25 questions'
//----------------------------------------------------------------------------------
export function subjectDetail(subject: QuizSubject): string {
  const questionCount = subject.quizzes.reduce((total, quiz) => total + quiz.questions.length, 0)
  const quizText = countLabel(subject.quizzes.length, 'quiz', 'quizzes')
  const questionText = countLabel(questionCount, 'question', 'questions')
  const detail = `${quizText} · ${questionText}`
  return detail
}

//----------------------------------------------------------------------------------
//  countLabel — a count with its noun, singular for 1
//  Params:  count    — the number
//           singular — the noun for 1, e.g. 'question'
//           plural   — the noun otherwise, e.g. 'questions'
//  Returns: e.g. '1 question', '5 questions'
//----------------------------------------------------------------------------------
export function countLabel(count: number, singular: string, plural: string): string {
  const noun = count === 1 ? singular : plural
  const label = `${count} ${noun}`
  return label
}
