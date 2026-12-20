//==============================================================================================
//  1) DESCRIPTION
//    questionSetRemote — reads the published question sets from Cloudflare R2
//    (QUESTIONSET_BASE_URL). Called only when the user asks on the Question sets screen — the
//    app never goes online by itself for sets.
//
//    Exports:
//      fetchSetList — the list file's rows (what is available to download)
//      fetchSetText — one set file's contents, by its exp_filename from the list
//
//  2) NOTES
//    Every request gives up after QUESTIONSET_FETCH_TIMEOUT_MS. Offline, timeout, HTTP error
//    or a bad list file all come back as { ok: false, error } with a readable message; nothing
//    throws. A set file's contents are checked by the caller (questionSetStore) before saving.
//
//  3) CHANGE HISTORY
//    2026-12-18 — new: question sets are downloaded from R2
//==============================================================================================

import { QUESTIONSET_BASE_URL, QUESTIONSET_FETCH_TIMEOUT_MS, QUESTIONSET_LIST_FILENAME } from '@/constants'
import { checkSetList, type CheckResult } from '@/questionSetCheck'
import type { table_SetListRow } from '@/types'

//----------------------------------------------------------------------------------
//  fetchSetList — reads and checks the list file
//  Returns: its rows in file order, or a readable error
//----------------------------------------------------------------------------------
export async function fetchSetList(): Promise<CheckResult<table_SetListRow[]>> {
  const fetched = await fetchText(QUESTIONSET_LIST_FILENAME)
  if (!fetched.ok) return fetched
  const result = checkSetList(fetched.data)
  return result
}

//----------------------------------------------------------------------------------
//  fetchSetText — reads one set file
//  Params:  exp_filename — the file's name, from the list file
//  Returns: the file's contents (not yet checked), or a readable error
//----------------------------------------------------------------------------------
export async function fetchSetText(exp_filename: string): Promise<CheckResult<string>> {
  const result = await fetchText(exp_filename)
  return result
}

//----------------------------------------------------------------------------------
//  fetchText — GET a file under QUESTIONSET_BASE_URL with a timeout
//  Params:  filename — the file's name
//  Returns: the response text, or a readable error
//----------------------------------------------------------------------------------
async function fetchText(filename: string): Promise<CheckResult<string>> {
  const url = QUESTIONSET_BASE_URL + encodeURIComponent(filename)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), QUESTIONSET_FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' })
    if (!response.ok) {
      const result: CheckResult<string> = {
        ok: false,
        error: `The question sets could not be downloaded (error ${response.status}).`
      }
      return result
    }
    const text = await response.text()
    const result: CheckResult<string> = { ok: true, data: text }
    return result
  } catch (error) {
    console.error('Question set not downloaded: ' + (error as Error).message)
    const result: CheckResult<string> = {
      ok: false,
      error: 'The question sets could not be downloaded. Check your internet connection and try again.'
    }
    return result
  } finally {
    clearTimeout(timer)
  }
}
