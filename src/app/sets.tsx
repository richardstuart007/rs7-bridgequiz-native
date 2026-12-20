//==============================================================================================
//  1) DESCRIPTION
//    SetsScreen — "Question sets": the sets on this phone (built-in and downloaded), each with
//    Use and, for a downloaded set, Delete; then "Get more", which on request reads the list of
//    published sets and offers a Download for each.
//
//  2) NOTES
//    The app goes online only when the user taps "Show available sets" or Download. A list
//    row's status (agreed D8): the phone holds that exp_title with the same exp_exported_at →
//    "Downloaded"; a different date → "Update"; not held → "Download"; a different
//    exp_version → "Needs a newer app" (not downloadable). A download is checked and stored
//    (replacing a held copy with the same exp_title); it does not change the active set, so
//    several sets can be downloaded in one visit. Use makes a set active and goes back to the
//    subject list (this screen is only opened from there).
//
//  3) CHANGE HISTORY
//    2026-12-18 — new: question sets
//    2026-12-20 — page is ScreenScroll, so "Show available sets" clears the phone's
//                 navigation bar
//    2026-12-20 — Use goes back to the subject list; a download no longer makes its set active
//    2026-12-20 — black text, larger headings; list button SET_BUTTON_COLOR
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-20 — first heading "Question sets on this phone" (the top bar shows the app name)
//==============================================================================================

import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, StyleSheet, Text } from 'react-native'

import QuestionSetRow, { type QuestionSetAction } from '@/components/QuestionSetRow'
import ScreenScroll from '@/components/ScreenScroll'
import { setQuizzes } from '@/quizData'
import { useQuestionSets } from '@/questionSetContext'
import { fetchSetList, fetchSetText } from '@/questionSetRemote'
import { deleteDownloadedSet, saveDownloadedSet } from '@/questionSetStore'
import { APP_FONTS, QUESTIONSET_BUILTIN_ID, QUESTIONSET_EXP_VERSION, SET_BUTTON_COLOR } from '@/constants'
import type { QuestionSet, table_SetListRow } from '@/types'

export default function SetsScreen() {
  const [setListRows, setSetListRows] = useState<table_SetListRow[] | null>(null)
  const [isLoadingList, setIsLoadingList] = useState(false)
  const [downloadingFilename, setDownloadingFilename] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const { sets, activeSet, chooseSet, reloadSets } = useQuestionSets()

  //----------------------------------------------------------------------------------------------
  //  handleShowList — reads the list of published sets
  //----------------------------------------------------------------------------------------------
  async function handleShowList(): Promise<void> {
    setIsLoadingList(true)
    setMessage('')
    const result = await fetchSetList()
    if (result.ok) setSetListRows(result.data)
    else setMessage(result.error)
    setIsLoadingList(false)
  }

  //----------------------------------------------------------------------------------------------
  //  handleUse — makes a set active, then goes back to the subject list
  //  Params:  id — the set's id
  //----------------------------------------------------------------------------------------------
  async function handleUse(id: string): Promise<void> {
    await chooseSet(id)
    router.back()
  }

  //----------------------------------------------------------------------------------------------
  //  handleDownload — downloads, checks and stores one set (the active set is unchanged)
  //  Params:  row — the set's list row
  //----------------------------------------------------------------------------------------------
  async function handleDownload(row: table_SetListRow): Promise<void> {
    setDownloadingFilename(row.exp_filename)
    setMessage('')
    const fetched = await fetchSetText(row.exp_filename)
    const saved = fetched.ok ? await saveDownloadedSet(row.exp_filename, fetched.data) : fetched
    if (saved.ok) {
      await reloadSets()
      setMessage(`${row.exp_title} downloaded.`)
    } else {
      setMessage(saved.error)
    }
    setDownloadingFilename(null)
  }

  //----------------------------------------------------------------------------------------------
  //  handleDelete — asks, then removes a downloaded set (the active set falls back to built-in)
  //  Params:  set — the downloaded set
  //----------------------------------------------------------------------------------------------
  function handleDelete(set: QuestionSet): void {
    const exp_title = set.data.texp_set.exp_title
    Alert.alert('Delete question set', `Remove ${exp_title} from this phone?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          deleteDownloadedSet(set.id)
          await reloadSets()
          if (set.id === activeSet.id) await chooseSet(QUESTIONSET_BUILTIN_ID)
        }
      }
    ])
  }

  const heldRows = sets.map(set => ({
    set,
    detail: setDetail(set),
    isActive: set.id === activeSet.id,
    actions: heldActions(set, set.id === activeSet.id, handleUse, handleDelete)
  }))
  const listRows = (setListRows ?? []).map(row => ({
    row,
    ...listRowStatus(row, sets, downloadingFilename, handleDownload)
  }))
  const showListRows = setListRows !== null
  const showNoListRows = setListRows !== null && setListRows.length === 0
  const showMessage = message !== ''
  const listButtonLabel = isLoadingList ? 'Loading…' : showListRows ? 'Refresh list' : 'Show available sets'

  return (
    <ScreenScroll>
      <Text style={styles.heading}>Question sets on this phone</Text>
      {heldRows.map(heldRow => (
        <QuestionSetRow
          key={heldRow.set.id}
          texp_set={heldRow.set.data.texp_set}
          detail={heldRow.detail}
          isActive={heldRow.isActive}
          actions={heldRow.actions}
        />
      ))}

      <Text style={styles.heading}>Get more</Text>
      <Text style={styles.note}>Downloads question sets from the internet. Nothing about you is sent.</Text>
      <Pressable onPress={handleShowList} disabled={isLoadingList} style={styles.listButton}>
        <Text style={styles.listButtonText}>{listButtonLabel}</Text>
      </Pressable>
      {showMessage && <Text style={styles.message}>{message}</Text>}
      {showNoListRows && <Text style={styles.note}>No question sets are published yet.</Text>}
      {listRows.map(listRow => (
        <QuestionSetRow
          key={listRow.row.exp_filename}
          texp_set={listRow.row}
          detail={listRow.detail}
          isActive={false}
          actions={listRow.actions}
        />
      ))}
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  setDetail — the detail line of a held set
//  Params:  set — the set
//  Returns: e.g. 'Built in · 19 quizzes · 368 questions'; questions counted are those in the
//           quizzes (a question with no answers is skipped, so not counted)
//----------------------------------------------------------------------------------------------
function setDetail(set: QuestionSet): string {
  const quizzes = setQuizzes(set.data)
  const quizCount = quizzes.length
  const questionCount = quizzes.reduce((total, quiz) => total + quiz.questions.length, 0)
  const source = set.isBuiltIn ? 'Built in' : 'Downloaded'
  const detail = `${source} · ${quizCount} quizzes · ${questionCount} questions`
  return detail
}

//----------------------------------------------------------------------------------------------
//  heldActions — the buttons of a held set: Use (or "In use"), and Delete for a download
//  Params:  set      — the set
//           isActive — whether it is the active set
//           onUse    — makes a set active and goes back to the subject list
//           onDelete — asks to delete a set
//  Returns: the buttons
//----------------------------------------------------------------------------------------------
function heldActions(
  set: QuestionSet,
  isActive: boolean,
  onUse: (id: string) => Promise<void>,
  onDelete: (set: QuestionSet) => void
): QuestionSetAction[] {
  const useAction: QuestionSetAction = isActive
    ? { label: 'In use', onPress: () => {}, disabled: true }
    : { label: 'Use', onPress: () => onUse(set.id) }
  const actions: QuestionSetAction[] = set.isBuiltIn
    ? [useAction]
    : [useAction, { label: 'Delete', onPress: () => onDelete(set) }]
  return actions
}

//----------------------------------------------------------------------------------------------
//  listRowStatus — the detail line and button of a published set (D8)
//  Params:  row                 — the set's list row
//           sets                — the sets on this phone
//           downloadingFilename — the set being downloaded, or null
//           onDownload          — downloads a set
//  Returns: { detail, actions }
//----------------------------------------------------------------------------------------------
function listRowStatus(
  row: table_SetListRow,
  sets: QuestionSet[],
  downloadingFilename: string | null,
  onDownload: (row: table_SetListRow) => Promise<void>
): { detail: string; actions: QuestionSetAction[] } {
  const held = sets.find(set => set.data.texp_set.exp_title === row.exp_title) ?? null
  const isBusy = downloadingFilename !== null
  const isThisDownloading = downloadingFilename === row.exp_filename
  const download = (): Promise<void> => onDownload(row)
  let status: { detail: string; actions: QuestionSetAction[] }
  if (row.exp_version !== QUESTIONSET_EXP_VERSION) {
    status = { detail: 'Needs a newer version of the app', actions: [] }
  } else if (held !== null && held.data.texp_set.exp_exported_at === row.exp_exported_at) {
    status = { detail: 'On this phone', actions: [{ label: 'Downloaded', onPress: () => {}, disabled: true }] }
  } else if (held !== null) {
    const label = isThisDownloading ? 'Downloading…' : 'Update'
    status = { detail: 'Update available', actions: [{ label, onPress: download, disabled: isBusy }] }
  } else {
    const label = isThisDownloading ? 'Downloading…' : 'Download'
    status = { detail: 'Not on this phone', actions: [{ label, onPress: download, disabled: isBusy }] }
  }
  return status
}

const styles = StyleSheet.create({
  heading: { fontFamily: APP_FONTS.bold, fontSize: 20, color: '#000000', marginTop: 8 },
  note: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#000000' },
  message: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#000000' },
  listButton: { backgroundColor: SET_BUTTON_COLOR, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  listButtonText: { color: '#ffffff', fontFamily: APP_FONTS.bold, fontSize: 16 }
})
