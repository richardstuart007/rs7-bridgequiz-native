//==============================================================================================
//  1) DESCRIPTION
//    QuestionSetProvider / useQuestionSets — the sets the app holds and the active one, shared
//    by every screen, so choosing or downloading a set refreshes the quiz list straight away.
//
//    QuestionSetProvider parameters:
//      children — the app's navigator
//
//    useQuestionSets returns:
//      sets        — every set held (built-in first, then downloaded by exp_title)
//      activeSet   — the set whose quizzes are listed
//      authors     — the active set's subjects grouped by author (A–Z), each subject with its
//                    quizzes in quiz order
//      chooseSet   — makes a held set active (remembered across restarts)
//      reloadSets  — re-reads the held sets after a download or delete
//
//  2) NOTES
//    Starts with the built-in set, so the first screen never waits; the held sets and the
//    remembered choice load straight after. If the remembered set is no longer held (deleted,
//    or its file failed the check) the active set falls back to the held set with the
//    built-in set's title, else the first held set.
//
//  3) CHANGE HISTORY
//    2026-12-18 — new: question sets
//    2026-12-19 — quizzes → subjects (home lists subjects, then a subject's quizzes)
//    2026-12-20 — subjects → authors (home groups subjects under author headings)
//==============================================================================================

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { setAuthors } from '@/quizData'
import { builtInSet, loadStoredSets, readActiveId, writeActiveId } from '@/questionSetStore'
import { QUESTIONSET_BUILTIN_ID } from '@/constants'
import type { QuestionSet, QuizAuthor } from '@/types'

type QuestionSetContextValue = {
  sets: QuestionSet[]
  activeSet: QuestionSet
  authors: QuizAuthor[]
  chooseSet: (id: string) => Promise<void>
  reloadSets: () => Promise<void>
}

const QuestionSetContext = createContext<QuestionSetContextValue | null>(null)

type Props = {
  children: ReactNode
}

export function QuestionSetProvider(props: Props) {
  const { children } = props

  const [sets, setSets] = useState<QuestionSet[]>(() => [builtInSet()])
  const [activeId, setActiveId] = useState<string>(QUESTIONSET_BUILTIN_ID)

  useEffect(() => {
    async function load() {
      const heldSets = await loadStoredSets()
      const savedId = await readActiveId()
      setSets(heldSets)
      setActiveId(savedId)
    }
    load()
  }, [])

  //----------------------------------------------------------------------------------------------
  //  chooseSet — makes a held set active and remembers it
  //  Params:  id — the set's id
  //----------------------------------------------------------------------------------------------
  async function chooseSet(id: string): Promise<void> {
    setActiveId(id)
    await writeActiveId(id)
  }

  //----------------------------------------------------------------------------------------------
  //  reloadSets — re-reads the held sets (after a download or delete)
  //----------------------------------------------------------------------------------------------
  async function reloadSets(): Promise<void> {
    const heldSets = await loadStoredSets()
    setSets(heldSets)
  }

  const activeSet = resolveActiveSet(sets, activeId)
  const authors = useMemo(() => setAuthors(activeSet.data), [activeSet])
  const value: QuestionSetContextValue = { sets, activeSet, authors, chooseSet, reloadSets }

  return <QuestionSetContext.Provider value={value}>{children}</QuestionSetContext.Provider>
}

//----------------------------------------------------------------------------------
//  useQuestionSets — the shared question-set state
//  Returns: see the file header; throws if used outside QuestionSetProvider
//----------------------------------------------------------------------------------
export function useQuestionSets(): QuestionSetContextValue {
  const value = useContext(QuestionSetContext)
  if (value === null) throw new Error('useQuestionSets must be used inside QuestionSetProvider')
  return value
}

//----------------------------------------------------------------------------------
//  resolveActiveSet — the set to show for a remembered id
//  Params:  sets     — the held sets
//           activeId — the remembered id
//  Returns: that set; else the held set with the built-in title; else the first; else built-in
//----------------------------------------------------------------------------------
function resolveActiveSet(sets: QuestionSet[], activeId: string): QuestionSet {
  const builtInTitle = builtInSet().data.texp_set.exp_title
  const activeSet =
    sets.find(set => set.id === activeId) ??
    sets.find(set => set.data.texp_set.exp_title === builtInTitle) ??
    sets[0] ??
    builtInSet()
  return activeSet
}
