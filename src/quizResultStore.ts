//==============================================================================================
//  1) DESCRIPTION
//    quizResultStore — the last result of each quiz, kept on the phone so the lists can show
//    which quizzes have been run.
//
//    Exports:
//      readQuizResults  — every saved result, keyed by rf_rfid
//      writeQuizResults — saves every result (the whole file is rewritten)
//
//  2) NOTES
//    One JSON file in the app's document folder (QUIZRESULT_FILENAME), next to the question-set
//    settings file. A result belongs to a reference (rf_rfid); subjects only add up their
//    references' results. Results are never cleared and never leave the phone. An entry that
//    fails the shape check is skipped. Nothing here throws: failures are logged and reading
//    falls back to no results.
//
//  3) CHANGE HISTORY
//    2026-12-20 — new: last result per quiz kept on the phone
//==============================================================================================

import { File, Paths } from 'expo-file-system'

import type { QuizResult, QuizResults } from '@/types'

const QUIZRESULT_FILENAME = 'rs7_bq_results.json'

//----------------------------------------------------------------------------------
//  readQuizResults — every saved result
//  Returns: the results keyed by rf_rfid (as text); {} when none are saved or the file
//           can't be read
//----------------------------------------------------------------------------------
export async function readQuizResults(): Promise<QuizResults> {
  const results: QuizResults = {}
  try {
    const file = resultFile()
    if (!file.exists) return results
    const parsed: unknown = JSON.parse(await file.text())
    if (typeof parsed !== 'object' || parsed === null) return results
    for (const [key, value] of Object.entries(parsed)) {
      if (isQuizResult(value)) results[key] = value
    }
  } catch (error) {
    console.error('Quiz results not read: ' + (error as Error).message)
  }
  return results
}

//----------------------------------------------------------------------------------
//  writeQuizResults — saves every result
//  Params:  results — the results keyed by rf_rfid (as text)
//----------------------------------------------------------------------------------
export async function writeQuizResults(results: QuizResults): Promise<void> {
  try {
    await resultFile().write(JSON.stringify(results))
  } catch (error) {
    console.error('Quiz result not saved: ' + (error as Error).message)
  }
}

//----------------------------------------------------------------------------------
//  resultFile — the file holding the results
//  Returns: the File (may not exist yet)
//----------------------------------------------------------------------------------
function resultFile(): File {
  const file = new File(Paths.document, QUIZRESULT_FILENAME)
  return file
}

//----------------------------------------------------------------------------------
//  isQuizResult — whether a stored value has the QuizResult shape
//  Params:  value — one stored entry
//  Returns: true when every field is present with the right type
//----------------------------------------------------------------------------------
function isQuizResult(value: unknown): value is QuizResult {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Partial<QuizResult>
  const isValid =
    typeof entry.correctCount === 'number' &&
    typeof entry.answeredCount === 'number' &&
    typeof entry.total === 'number' &&
    typeof entry.date === 'string'
  return isValid
}
