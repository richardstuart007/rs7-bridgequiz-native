//==============================================================================================
//  1) DESCRIPTION
//    QuestionSetRow — one question set on the Question sets screen: its exp_title, its levels
//    (sb_level joined with ", "), a detail line, the export date, and a row of action buttons.
//    Used for both lists on that screen — sets on this phone and sets available to download —
//    so the two look the same.
//
//    Parameters:
//      texp_set — the set's own row (title, levels, export date)
//      detail   — a line under the title, e.g. '19 quizzes · 368 questions' or 'Not on this phone'
//      isActive — true for the set whose quizzes are listed (light blue, as on home)
//      actions  — the buttons, left to right: label, onPress, disabled (greyed, not tappable)
//
//  3) CHANGE HISTORY
//    2026-12-18 — new: question sets
//    2026-12-20 — blue outline on every set, the one in use light blue like home's question set
//                 box; black, larger text
//    2026-12-20 — text in the app's own font (APP_FONTS)
//==============================================================================================

import { Pressable, StyleSheet, Text, View } from 'react-native'

import { APP_FONTS, SET_BOX_COLOR, SET_BUTTON_COLOR } from '@/constants'
import type { table_Set } from '@/types'

export type QuestionSetAction = {
  label: string
  onPress: () => void
  disabled?: boolean
}

type Props = {
  texp_set: table_Set
  detail: string
  isActive: boolean
  actions: QuestionSetAction[]
}

export default function QuestionSetRow(props: Props) {
  const { texp_set, detail, isActive, actions } = props

  const rowStyle = isActive ? [styles.row, styles.activeRow] : styles.row
  const levelText = texp_set.sb_level.join(', ')
  const exportedText = `Exported ${formatExportedAt(texp_set.exp_exported_at)}`
  const buttons = actions.map(action => ({
    ...action,
    style: action.disabled ? [styles.button, styles.disabledButton] : styles.button
  }))

  return (
    <View style={rowStyle}>
      <Text style={styles.title}>{texp_set.exp_title}</Text>
      <Text style={styles.level}>{levelText}</Text>
      <Text style={styles.detail}>{detail}</Text>
      <Text style={styles.detail}>{exportedText}</Text>
      <View style={styles.buttons}>
        {buttons.map(button => (
          <Pressable key={button.label} onPress={button.onPress} disabled={button.disabled} style={button.style}>
            <Text style={styles.buttonText}>{button.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  formatExportedAt — an export time as a short date
//  Params:  exp_exported_at — UTC ISO time
//  Returns: e.g. '18 Dec 2026', or the text as given when it is not a date
//----------------------------------------------------------------------------------------------
function formatExportedAt(exp_exported_at: string): string {
  const date = new Date(exp_exported_at)
  const text = Number.isNaN(date.getTime())
    ? exp_exported_at
    : date.toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })
  return text
}

const styles = StyleSheet.create({
  row: {
    borderRadius: 8,
    borderWidth: 2,
    borderColor: SET_BUTTON_COLOR,
    backgroundColor: '#ffffff',
    padding: 12,
    gap: 3
  },
  activeRow: { backgroundColor: SET_BOX_COLOR },
  title: { fontFamily: APP_FONTS.bold, fontSize: 20, color: '#000000' },
  level: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#000000' },
  detail: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#000000' },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  button: { backgroundColor: SET_BUTTON_COLOR, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 14 },
  disabledButton: { backgroundColor: '#6b7280' },
  buttonText: { color: '#ffffff', fontFamily: APP_FONTS.bold, fontSize: 14 }
})
