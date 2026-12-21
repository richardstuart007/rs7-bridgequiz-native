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
//    settings file. On web (local testing only) there is no file storage, so the same JSON is
//    kept in the browser's localStorage under QUIZRESULT_WEB_KEY. A result belongs to a
//    reference (rf_rfid); subjects only add up their references' results. Results are never
//    cleared and never leave the phone. An entry that fails the shape check is skipped. Nothing
//    here throws: failures are logged and reading falls back to no results.
//
//  3) CHANGE HISTORY
//    2026-12-20 — new: last result per quiz kept on the phone
//    2026-12-21 — on web, results are kept in localStorage (was an error on every answer)
//==============================================================================================

import { File, Paths } from 'expo-file-system'
import { Platform } from 'react-native'

import type { QuizResult, QuizResults } from '@/types'

const QUIZRESULT_FILENAME = 'rs7_bq_results.json'
const QUIZRESULT_WEB_KEY = 'rs7_bq_results'

//----------------------------------------------------------------------------------
//  readQuizResults — every saved result
//  Returns: the results keyed by rf_rfid (as text); {} when none are saved or the file
//           can't be read
//----------------------------------------------------------------------------------
export async function readQuizResults(): Promise<QuizResults> {
  const results: QuizResults = {}
  try {
    const text = await readResultText()
    if (text === null) return results
    const parsed: unknown = JSON.parse(text)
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
    const text = JSON.stringify(results)
    if (Platform.OS === 'web') localStorage.setItem(QUIZRESULT_WEB_KEY, text)
    else await resultFile().write(text)
  } catch (error) {
    console.error('Quiz result not saved: ' + (error as Error).message)
  }
}

//----------------------------------------------------------------------------------
//  readResultText — the saved results as JSON text, from the file or (web) localStorage
//  Returns: the text, or null when nothing has been saved
//----------------------------------------------------------------------------------
async function readResultText(): Promise<string | null> {
  if (Platform.OS === 'web') {
    const webText = localStorage.getItem(QUIZRESULT_WEB_KEY)
    return webText
  }
  const file = resultFile()
  if (!file.exists) return null
  const fileText = await file.text()
  return fileText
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
