//==============================================================================================
//  1) DESCRIPTION
//    questionSetStore — the question sets held on the phone, and which one is active.
//
//    Exports:
//      builtInSet          — the bundled set (src/data/quiz.json); always available offline
//      loadStoredSets      — every set the app holds: the built-in set, then downloaded ones
//      saveDownloadedSet   — checks a downloaded file and stores it
//      deleteDownloadedSet — removes a downloaded set
//      readActiveId        — the active set's id, as last chosen
//      writeActiveId       — remembers the active set's id
//
//  2) NOTES
//    Each downloaded set is one file in the app's document folder (QUESTIONSET_FOLDER), named
//    by its exp_filename. Saving a set whose exp_title is already held replaces that copy.
//    A downloaded set with the built-in set's exp_title takes its place in the list (the
//    built-in set returns if that download is deleted). The active id lives in
//    QUESTIONSET_SETTINGS_FILENAME. A stored file that no longer passes the check is skipped,
//    never shown. Nothing here throws: failures are logged and fall back to the built-in set.
//
//  3) CHANGE HISTORY
//    2026-12-18 — new: question sets are downloaded and kept on the phone
//==============================================================================================

import { Directory, File, Paths } from 'expo-file-system'

import quizJson from '@/data/quiz.json'
import { QUESTIONSET_BUILTIN_ID } from '@/constants'
import { checkQuestionSet, type CheckResult } from '@/questionSetCheck'
import type { QuestionSet, QuizData } from '@/types'

const QUESTIONSET_FOLDER = 'quizsets'
const QUESTIONSET_SETTINGS_FILENAME = 'rs7_bq_settings.json'
const SAFE_FILENAME = /^[A-Za-z0-9._-]+\.json$/

const builtInData: QuizData = quizJson

type Settings = { active_id: string }

//----------------------------------------------------------------------------------
//  builtInSet — the bundled set
//  Returns: the built-in QuestionSet
//----------------------------------------------------------------------------------
export function builtInSet(): QuestionSet {
  const set: QuestionSet = { id: QUESTIONSET_BUILTIN_ID, isBuiltIn: true, data: builtInData }
  return set
}

//----------------------------------------------------------------------------------
//  loadStoredSets — every set the app holds
//  Returns: the built-in set (unless a download with its exp_title replaces it), then the
//           downloaded sets by exp_title
//----------------------------------------------------------------------------------
export async function loadStoredSets(): Promise<QuestionSet[]> {
  const downloaded: QuestionSet[] = []
  try {
    const folder = setFolder()
    if (folder.exists) {
      for (const entry of folder.list()) {
        if (!(entry instanceof File) || !entry.name.endsWith('.json')) continue
        const checked = checkQuestionSet(await entry.text())
        if (checked.ok) downloaded.push({ id: entry.name, isBuiltIn: false, data: checked.data })
      }
    }
  } catch (error) {
    console.error('Downloaded question sets not read: ' + (error as Error).message)
  }
  downloaded.sort((a, b) => a.data.texp_set.exp_title.localeCompare(b.data.texp_set.exp_title))
  const builtIn = builtInSet()
  const isReplaced = downloaded.some(set => set.data.texp_set.exp_title === builtIn.data.texp_set.exp_title)
  const sets = isReplaced ? downloaded : [builtIn, ...downloaded]
  return sets
}

//----------------------------------------------------------------------------------
//  saveDownloadedSet — checks a downloaded set file and stores it, replacing any held copy
//  with the same exp_title
//  Params:  exp_filename — the file's name, from the list file
//           text         — the file's contents
//  Returns: the stored set, or a readable error (nothing is stored on error)
//----------------------------------------------------------------------------------
export async function saveDownloadedSet(exp_filename: string, text: string): Promise<CheckResult<QuestionSet>> {
  if (!SAFE_FILENAME.test(exp_filename)) {
    const result: CheckResult<QuestionSet> = { ok: false, error: 'The question set has an unusable file name.' }
    return result
  }
  const checked = checkQuestionSet(text)
  if (!checked.ok) return checked
  try {
    const folder = setFolder()
    folder.create({ idempotent: true })
    //
    //  Remove any other held copy of the same set (same exp_title, different file name)
    //
    const held = await loadStoredSets()
    for (const set of held) {
      const isSameTitle = set.data.texp_set.exp_title === checked.data.texp_set.exp_title
      if (!set.isBuiltIn && isSameTitle && set.id !== exp_filename) deleteDownloadedSet(set.id)
    }
    const file = new File(folder, exp_filename)
    await file.write(text)
    const set: QuestionSet = { id: exp_filename, isBuiltIn: false, data: checked.data }
    const result: CheckResult<QuestionSet> = { ok: true, data: set }
    return result
  } catch (error) {
    console.error('Question set not saved: ' + (error as Error).message)
    const result: CheckResult<QuestionSet> = { ok: false, error: 'The question set could not be saved on this phone.' }
    return result
  }
}

//----------------------------------------------------------------------------------
//  deleteDownloadedSet — removes a downloaded set's file (the built-in set is never removed)
//  Params:  id — the set's id (its file name)
//----------------------------------------------------------------------------------
export function deleteDownloadedSet(id: string): void {
  if (id === QUESTIONSET_BUILTIN_ID || !SAFE_FILENAME.test(id)) return
  try {
    const file = new File(setFolder(), id)
    if (file.exists) file.delete()
  } catch (error) {
    console.error('Question set not deleted: ' + (error as Error).message)
  }
}

//----------------------------------------------------------------------------------
//  readActiveId — the active set's id, as last chosen
//  Returns: the saved id, or QUESTIONSET_BUILTIN_ID when none is saved or it can't be read
//----------------------------------------------------------------------------------
export async function readActiveId(): Promise<string> {
  try {
    const file = settingsFile()
    if (!file.exists) return QUESTIONSET_BUILTIN_ID
    const settings = JSON.parse(await file.text()) as Partial<Settings>
    const active_id = typeof settings.active_id === 'string' ? settings.active_id : QUESTIONSET_BUILTIN_ID
    return active_id
  } catch (error) {
    console.error('Active question set not read: ' + (error as Error).message)
    return QUESTIONSET_BUILTIN_ID
  }
}

//----------------------------------------------------------------------------------
//  writeActiveId — remembers the active set's id
//  Params:  active_id — the set's id
//----------------------------------------------------------------------------------
export async function writeActiveId(active_id: string): Promise<void> {
  try {
    const settings: Settings = { active_id }
    await settingsFile().write(JSON.stringify(settings))
  } catch (error) {
    console.error('Active question set not saved: ' + (error as Error).message)
  }
}

//----------------------------------------------------------------------------------
//  setFolder — the folder holding downloaded set files
//  Returns: the Directory (may not exist yet)
//----------------------------------------------------------------------------------
function setFolder(): Directory {
  const folder = new Directory(Paths.document, QUESTIONSET_FOLDER)
  return folder
}

//----------------------------------------------------------------------------------
//  settingsFile — the file holding the active set's id
//  Returns: the File (may not exist yet)
//----------------------------------------------------------------------------------
function settingsFile(): File {
  const file = new File(Paths.document, QUESTIONSET_SETTINGS_FILENAME)
  return file
}
