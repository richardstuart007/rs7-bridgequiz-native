//==============================================================================================
//  1) DESCRIPTION
//    QuizResultProvider / useQuizResults — the last result of each quiz, shared by every
//    screen, so a result saved during a quiz shows on the lists straight away.
//
//    QuizResultProvider parameters:
//      children — the app's navigator
//
//    useQuizResults returns:
//      results    — every saved result, keyed by rf_rfid (as text)
//      saveResult — saves one quiz's result, replacing its previous one
//
//  2) NOTES
//    Starts empty and loads the saved results straight after, so the first screen never
//    waits. The quiz saves after every answer, so a quiz left part-way keeps what was done.
//
//  3) CHANGE HISTORY
//    2026-12-20 — new: last result per quiz kept on the phone
//==============================================================================================

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

import { readQuizResults, writeQuizResults } from '@/quizResultStore'
import type { QuizResult, QuizResults } from '@/types'

type QuizResultContextValue = {
  results: QuizResults
  saveResult: (rf_rfid: number, result: QuizResult) => Promise<void>
}

const QuizResultContext = createContext<QuizResultContextValue | null>(null)

type Props = {
  children: ReactNode
}

export function QuizResultProvider(props: Props) {
  const { children } = props

  const [results, setResults] = useState<QuizResults>({})

  //
  //  The latest results, so back-to-back saves each build on the one before
  //
  const resultsRef = useRef<QuizResults>({})

  useEffect(() => {
    async function load() {
      const savedResults = await readQuizResults()
      //
      //  A result saved before loading finished wins over the stored copy
      //
      const merged = { ...savedResults, ...resultsRef.current }
      resultsRef.current = merged
      setResults(merged)
    }
    load()
  }, [])

  //----------------------------------------------------------------------------------------------
  //  saveResult — saves one quiz's result, replacing its previous one
  //  Params:  rf_rfid — the quiz's reference
  //           result  — its result so far
  //----------------------------------------------------------------------------------------------
  async function saveResult(rf_rfid: number, result: QuizResult): Promise<void> {
    const next: QuizResults = { ...resultsRef.current, [String(rf_rfid)]: result }
    resultsRef.current = next
    setResults(next)
    await writeQuizResults(next)
  }

  const value: QuizResultContextValue = { results, saveResult }

  return <QuizResultContext.Provider value={value}>{children}</QuizResultContext.Provider>
}

//----------------------------------------------------------------------------------
//  useQuizResults — the shared quiz results
//  Returns: see the file header; throws if used outside QuizResultProvider
//----------------------------------------------------------------------------------
export function useQuizResults(): QuizResultContextValue {
  const value = useContext(QuizResultContext)
  if (value === null) throw new Error('useQuizResults must be used inside QuizResultProvider')
  return value
}
