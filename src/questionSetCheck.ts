//==============================================================================================
//  1) DESCRIPTION
//    questionSetCheck — the runtime check of a downloaded file, before the app uses or stores
//    it. The bundled set is checked by `npx tsc --noEmit` instead; a downloaded file can only
//    be checked here.
//
//    Exports:
//      checkQuestionSet — parses and checks one set file (contract v3)
//      checkSetList     — parses and checks the list file (a texp_set array)
//      CheckResult      — { ok: true, data } or { ok: false, error } (a readable message)
//
//  2) NOTES
//    exp_version is checked before anything else, so a file for an older or newer app gets a
//    clear message rather than a list of missing fields. Only the shape is checked (types of
//    the columns the app reads): rs7-bridgeschool exports its data unchecked (CONSUMABLES.md),
//    so a question with no answers, or whose qq_rfid is not in trf_reference, is accepted
//    here and dealt with when the quizzes are built (quizData.ts). Columns the app doesn't
//    read are ignored. Never throws.
//
//  3) CHANGE HISTORY
//    2026-12-18 — new: question sets are downloaded, so files are checked at run time
//    2026-12-20 — qq_ans may be null or empty, and a qq_rfid need not be in trf_reference
//                 (questionLinkError removed); trf_reference.wh_title checked when present
//==============================================================================================

import { QUESTIONSET_EXP_VERSION, QUESTIONSET_MAXBYTES } from '@/constants'
import type { QuizData, table_SetListRow } from '@/types'

export type CheckResult<T> = { ok: true; data: T } | { ok: false; error: string }

type Row = Record<string, unknown>

//----------------------------------------------------------------------------------
//  checkQuestionSet — parses and checks one set file
//  Params:  text — the file's contents
//  Returns: the set, or a readable error
//----------------------------------------------------------------------------------
export function checkQuestionSet(text: string): CheckResult<QuizData> {
  const parsed = parseJson(text)
  if (!parsed.ok) return parsed
  const file = parsed.data
  if (!isRow(file) || !isRow(file.texp_set)) {
    const result: CheckResult<QuizData> = { ok: false, error: 'This is not a question-set file.' }
    return result
  }
  const setError = setRowError(file.texp_set, 'texp_set')
  const tableError =
    setError ??
    tableRowsError(file.tsb_subject, 'tsb_subject', subjectRowError) ??
    tableRowsError(file.trf_reference, 'trf_reference', referenceRowError) ??
    tableRowsError(file.tqq_questions, 'tqq_questions', questionRowError)
  if (tableError !== null) {
    const result: CheckResult<QuizData> = { ok: false, error: tableError }
    return result
  }
  const data = file as unknown as QuizData
  const result: CheckResult<QuizData> = { ok: true, data }
  return result
}

//----------------------------------------------------------------------------------
//  checkSetList — parses and checks the list file
//  Params:  text — the file's contents
//  Returns: its rows in file order, or a readable error
//----------------------------------------------------------------------------------
export function checkSetList(text: string): CheckResult<table_SetListRow[]> {
  const parsed = parseJson(text)
  if (!parsed.ok) return parsed
  const file = parsed.data
  if (!isRow(file) || !Array.isArray(file.texp_set)) {
    const result: CheckResult<table_SetListRow[]> = {
      ok: false,
      error: 'The list of question sets could not be read.'
    }
    return result
  }
  const error = tableRowsError(file.texp_set, 'texp_set', listRowError)
  if (error !== null) {
    const result: CheckResult<table_SetListRow[]> = { ok: false, error }
    return result
  }
  const result: CheckResult<table_SetListRow[]> = {
    ok: true,
    data: file.texp_set as table_SetListRow[]
  }
  return result
}

//----------------------------------------------------------------------------------
//  parseJson — size check, then JSON.parse without throwing
//  Params:  text — the file's contents
//  Returns: the parsed value, or a readable error
//----------------------------------------------------------------------------------
function parseJson(text: string): CheckResult<unknown> {
  const bytes = new TextEncoder().encode(text).length
  if (bytes > QUESTIONSET_MAXBYTES) {
    const result: CheckResult<unknown> = { ok: false, error: 'The file is too large.' }
    return result
  }
  try {
    const data: unknown = JSON.parse(text)
    const result: CheckResult<unknown> = { ok: true, data }
    return result
  } catch {
    const result: CheckResult<unknown> = { ok: false, error: 'The file is not valid JSON.' }
    return result
  }
}

//----------------------------------------------------------------------------------
//  setRowError — checks a texp_set row; exp_version first, for a clear message
//  Params:  row  — the row
//           name — where it is, for the message
//  Returns: a readable error, or null when the row is good
//----------------------------------------------------------------------------------
function setRowError(row: Row, name: string): string | null {
  if (row.exp_version !== QUESTIONSET_EXP_VERSION) {
    const error = 'This question set is for a different version of rs7 Bridge Quiz. Update the app.'
    return error
  }
  const error = fieldsError(row, name, {
    exp_title: isNonEmptyString,
    sb_level: isStringArray,
    exp_exported_at: isString
  })
  return error
}

//----------------------------------------------------------------------------------
//  listRowError — checks one list-file row (texp_set row plus exp_filename). A row for
//  another exp_version is allowed here: the sets screen shows it as needing a newer app
//  Params:  row  — the row
//           name — where it is, for the message
//  Returns: a readable error, or null when the row is good
//----------------------------------------------------------------------------------
function listRowError(row: Row, name: string): string | null {
  const error = fieldsError(row, name, {
    exp_version: isNumber,
    exp_title: isNonEmptyString,
    sb_level: isStringArray,
    exp_exported_at: isString,
    exp_filename: isNonEmptyString
  })
  return error
}

//----------------------------------------------------------------------------------
//  subjectRowError — checks one tsb_subject row
//  Params:  row, name — the row and where it is
//  Returns: a readable error, or null
//----------------------------------------------------------------------------------
function subjectRowError(row: Row, name: string): string | null {
  const error = fieldsError(row, name, {
    sb_sbid: isNumber,
    sb_owner: isString,
    sb_subject: isString,
    sb_title: isString,
    sb_level: isString
  })
  return error
}

//----------------------------------------------------------------------------------
//  referenceRowError — checks one trf_reference row; wh_title may be missing (older sets)
//  Params:  row, name — the row and where it is
//  Returns: a readable error, or null
//----------------------------------------------------------------------------------
function referenceRowError(row: Row, name: string): string | null {
  const error = fieldsError(row, name, {
    rf_rfid: isNumber,
    rf_sbid: isNumber,
    rf_desc: isString,
    wh_title: isStringOrNullOrMissing
  })
  return error
}

//----------------------------------------------------------------------------------
//  questionRowError — checks one tqq_questions row; qq_ans may be null or empty
//  Params:  row, name — the row and where it is
//  Returns: a readable error, or null
//----------------------------------------------------------------------------------
function questionRowError(row: Row, name: string): string | null {
  const error = fieldsError(row, name, {
    qq_qqid: isNumber,
    qq_sbid: isNumber,
    qq_rfid: isNumber,
    qq_seq: isNumber,
    qq_detail: isString,
    qq_ans: isStringArrayOrNull,
    qq_rounds: isRoundsOrNull,
    qq_north: isStringArrayOrNull,
    qq_east: isStringArrayOrNull,
    qq_south: isStringArrayOrNull,
    qq_west: isStringArrayOrNull,
    qq_help: isStringOrNull
  })
  return error
}

//----------------------------------------------------------------------------------
//  tableRowsError — checks that a table is an array and every row passes rowError
//  Params:  rows     — the table's value
//           name     — the table name, for the message
//           rowError — the row check
//  Returns: the first readable error, or null
//----------------------------------------------------------------------------------
function tableRowsError(
  rows: unknown,
  name: string,
  rowError: (row: Row, name: string) => string | null
): string | null {
  if (!Array.isArray(rows)) {
    const error = `The file has no ${name} table.`
    return error
  }
  for (let i = 0; i < rows.length; i++) {
    const row: unknown = rows[i]
    const rowName = `${name} row ${i + 1}`
    const error = isRow(row) ? rowError(row, rowName) : `${rowName} is not a row.`
    if (error !== null) return error
  }
  return null
}

//----------------------------------------------------------------------------------
//  fieldsError — checks a row's fields against their type tests
//  Params:  row    — the row
//           name   — where it is, for the message
//           fields — column name → type test
//  Returns: a readable error naming the first bad column, or null
//----------------------------------------------------------------------------------
function fieldsError(
  row: Row,
  name: string,
  fields: Record<string, (value: unknown) => boolean>
): string | null {
  for (const [column, isValid] of Object.entries(fields)) {
    if (!isValid(row[column])) {
      const error = `${name}: ${column} is missing or wrong.`
      return error
    }
  }
  return null
}

//----------------------------------------------------------------------------------
//  isRow — a plain object (one table row)
//  Params:  value — anything
//  Returns: true when value is an object that is not null or an array
//----------------------------------------------------------------------------------
function isRow(value: unknown): value is Row {
  const result = typeof value === 'object' && value !== null && !Array.isArray(value)
  return result
}

//----------------------------------------------------------------------------------
//  isString — a string
//  Params:  value — anything
//  Returns: true when value is a string
//----------------------------------------------------------------------------------
function isString(value: unknown): boolean {
  const result = typeof value === 'string'
  return result
}

//----------------------------------------------------------------------------------
//  isNonEmptyString — a string with more than spaces
//  Params:  value — anything
//  Returns: true when value is a non-blank string
//----------------------------------------------------------------------------------
function isNonEmptyString(value: unknown): boolean {
  const result = typeof value === 'string' && value.trim() !== ''
  return result
}

//----------------------------------------------------------------------------------
//  isStringOrNull — a string or null
//  Params:  value — anything
//  Returns: true when value is a string or null
//----------------------------------------------------------------------------------
function isStringOrNull(value: unknown): boolean {
  const result = value === null || typeof value === 'string'
  return result
}

//----------------------------------------------------------------------------------
//  isStringOrNullOrMissing — a string, null, or no value (a column older sets don't have)
//  Params:  value — anything
//  Returns: true when value is a string, null or undefined
//----------------------------------------------------------------------------------
function isStringOrNullOrMissing(value: unknown): boolean {
  const result = value === undefined || isStringOrNull(value)
  return result
}

//----------------------------------------------------------------------------------
//  isNumber — a finite number
//  Params:  value — anything
//  Returns: true when value is a finite number
//----------------------------------------------------------------------------------
function isNumber(value: unknown): boolean {
  const result = typeof value === 'number' && Number.isFinite(value)
  return result
}

//----------------------------------------------------------------------------------
//  isStringArray — an array of strings
//  Params:  value — anything
//  Returns: true when value is an array whose items are all strings
//----------------------------------------------------------------------------------
function isStringArray(value: unknown): boolean {
  const result = Array.isArray(value) && value.every(isString)
  return result
}

//----------------------------------------------------------------------------------
//  isStringArrayOrNull — an array of strings, or null (a hand)
//  Params:  value — anything
//  Returns: true when value is null or an array of strings
//----------------------------------------------------------------------------------
function isStringArrayOrNull(value: unknown): boolean {
  const result = value === null || isStringArray(value)
  return result
}

//----------------------------------------------------------------------------------
//  isRoundsOrNull — qq_rounds: rows of bid codes (string or null), or null
//  Params:  value — anything
//  Returns: true when value is null or an array of arrays of strings/nulls
//----------------------------------------------------------------------------------
function isRoundsOrNull(value: unknown): boolean {
  const result =
    value === null ||
    (Array.isArray(value) && value.every(round => Array.isArray(round) && round.every(isStringOrNull)))
  return result
}
