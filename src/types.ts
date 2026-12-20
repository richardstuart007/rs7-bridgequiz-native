//==============================================================================================
//  1) DESCRIPTION
//    Data shapes for the app. Field names match the web quiz's database columns exactly
//    (no aliases). A question-set file (contract v3) is "tables in JSON form": each key is a
//    table name holding its rows.
//
//    table_Set — the set's own row (texp_set; not a database table):
//      exp_version     — file-format version (QUESTIONSET_EXP_VERSION); the same in every file
//      exp_title       — the set's name, e.g. 'NZB Beginners'; a set with the same title
//                        replaces the stored copy
//      sb_level        — the levels the set covers, e.g. ['Intermediate', 'Advanced']
//      exp_exported_at — UTC time the set was exported; tells two copies of a set apart
//
//    table_SetListRow — one row of the list file: table_Set plus
//      exp_filename — the set file's name under QUESTIONSET_BASE_URL
//
//    table_Subject — one quiz subject (table tsb_subject):
//      sb_sbid    — subject id; questions link to it by qq_sbid
//      sb_owner   — owner
//      sb_subject — subject code
//      sb_title   — subject name; the quiz name when the subject is one whole quiz
//      sb_level   — level (Beginner, Intermediate, ...)
//
//    table_Reference — one video or document (table trf_reference):
//      rf_rfid  — reference id; questions link to it by qq_rfid
//      rf_sbid  — the subject it belongs to
//      rf_desc  — the reference name; the quiz name when it has questions
//      wh_title — the author's name, or null; missing in sets exported before 2026-12-19.
//                 Other new fields (rf_type, rf_pubtype, rf_link) are not read yet
//
//    table_Questions — one question (table tqq_questions):
//      qq_qqid   — question id
//      qq_sbid   — the subject it belongs to
//      qq_rfid   — the video (quiz) it belongs to; 0 = no video (the whole subject is one quiz)
//      qq_seq    — sequence within the subject
//      qq_detail — the question text
//      qq_ans    — the answers; qq_ans[0] is always the correct one. Null or empty can be
//                  exported (the data is not checked): such a question is skipped
//      qq_rounds — bidding, one row per round of N/E/S/W bid codes, or null
//      qq_north / qq_east / qq_south / qq_west — a hand as four suit strings (S, H, D, C), or
//                  null; 'n'/'N' means an empty suit
//      qq_help   — help text shown after answering; null or '' when there is none
//
//    QuizData — one whole question-set file (contract v3):
//      texp_set      — the set's own row
//      tsb_subject   — its subjects, in quiz order
//      trf_reference — their videos, in quiz order within a subject (may be empty)
//      tqq_questions — their questions, in qq_sbid, qq_seq order
//
//    QuestionSet — a set held by the app:
//      id        — QUESTIONSET_BUILTIN_ID for the bundled set, else the stored file's name
//      isBuiltIn — true for the bundled set (cannot be deleted)
//      data      — the file's contents
//
//    QuizQuestion — a question that can be asked: table_Questions with at least one answer
//
//    Quiz — one quiz derived from a set (see quizData.ts):
//      sb_sbid   — its subject
//      rf_rfid   — its reference, or 0 for the subject's unlinked questions
//      title     — rf_desc for a reference quiz, sb_title for a whole-subject quiz
//      questions — its questions, in file order
//
//    QuizSubject — one subject of a set with its quizzes (see quizData.ts):
//      sb_sbid  — the subject
//      sb_title — its name
//      quizzes  — its quizzes, in quiz order (at least one)
//
//    QuizAuthor — one author of a set with their subjects (see quizData.ts):
//      wh_title — the author's name, or null when the references have none
//      subjects — the author's subjects, in quiz order (at least one)
//
//    QuizResult — the last result of one quiz, kept on the phone (see quizResultStore.ts):
//      correctCount  — answers that were right
//      answeredCount — questions answered (less than total when the quiz was left part-way)
//      total         — questions in the quiz
//      date          — when the last answer was given (ISO text)
//
//    QuizResults — every saved QuizResult, keyed by the quiz's rf_rfid (as text)
//
//  3) CHANGE HISTORY
//    2026-10-25 — contract v2: table_Reference, QuizData.references, qq_rfid (one quiz per
//                 video, so Lebensohl's 5 parts are separate quizzes)
//    2026-12-18 — contract v3: keys are table names (texp_set, tsb_subject, trf_reference,
//                 tqq_questions); table_Set, table_SetListRow, QuestionSet and Quiz added;
//                 qq_rfid 0 = whole-subject quiz
//    2026-12-19 — QuizSubject added (home screen lists subjects)
//    2026-12-20 — qq_ans may be null (unchecked export); QuizQuestion, QuizAuthor and
//                 table_Reference.wh_title added
//    2026-12-20 — QuizResult and QuizResults added (last result per quiz kept on the phone)
//==============================================================================================

export type table_Set = {
  exp_version: number
  exp_title: string
  sb_level: string[]
  exp_exported_at: string
}

export type table_SetListRow = table_Set & {
  exp_filename: string
}

export type table_Subject = {
  sb_sbid: number
  sb_owner: string
  sb_subject: string
  sb_title: string
  sb_level: string
}

export type table_Reference = {
  rf_rfid: number
  rf_sbid: number
  rf_desc: string
  wh_title?: string | null
}

export type table_Questions = {
  qq_qqid: number
  qq_sbid: number
  qq_rfid: number
  qq_seq: number
  qq_detail: string
  qq_ans: string[] | null
  qq_rounds: (string | null)[][] | null
  qq_north: string[] | null
  qq_east: string[] | null
  qq_south: string[] | null
  qq_west: string[] | null
  qq_help: string | null
}

export type QuizData = {
  texp_set: table_Set
  tsb_subject: table_Subject[]
  trf_reference: table_Reference[]
  tqq_questions: table_Questions[]
}

export type QuestionSet = {
  id: string
  isBuiltIn: boolean
  data: QuizData
}

export type QuizQuestion = table_Questions & {
  qq_ans: string[]
}

export type Quiz = {
  sb_sbid: number
  rf_rfid: number
  title: string
  questions: QuizQuestion[]
}

export type QuizSubject = {
  sb_sbid: number
  sb_title: string
  quizzes: Quiz[]
}

export type QuizAuthor = {
  wh_title: string | null
  subjects: QuizSubject[]
}

export type QuizResult = {
  correctCount: number
  answeredCount: number
  total: number
  date: string
}

export type QuizResults = Record<string, QuizResult>
