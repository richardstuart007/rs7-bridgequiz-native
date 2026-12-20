//==============================================================================================
//  1) DESCRIPTION
//    QuizChoices — the question text and its answer buttons, in the shuffled order given.
//    Before an answer is picked every button can be tapped; once one is picked the buttons
//    lock, the correct answer turns green and a wrong pick turns red. Each button has a
//    small radio-button circle on its left; the picked answer's circle is filled. One tap answers.
//
//    Parameters:
//      qq_detail   — the question text
//      choices     — the answers in display order: { qq_ansIndex, text } where qq_ansIndex
//                    is the answer's position in qq_ans (0 = correct)
//      pickedIndex — qq_ansIndex of the picked answer, or null before an answer is picked
//      onPick      — tap on an answer, given its qq_ansIndex
//
//  3) CHANGE HISTORY
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-20 — radio-button circle on each answer
//==============================================================================================

import { Pressable, StyleSheet, Text, View } from 'react-native'

import { APP_FONTS } from '@/constants'

const CIRCLE_SIZE = 10

export type QuizChoice = {
  qq_ansIndex: number
  text: string
}

type Props = {
  qq_detail: string
  choices: QuizChoice[]
  pickedIndex: number | null
  onPick: (qq_ansIndex: number) => void
}

export default function QuizChoices(props: Props) {
  const { qq_detail, choices, pickedIndex, onPick } = props

  const isAnswered = pickedIndex !== null
  const buttons = choices.map(choice => {
    const isPicked = choice.qq_ansIndex === pickedIndex
    const isMarked = isAnswered && (choice.qq_ansIndex === 0 || isPicked)
    return {
      choice,
      style: [styles.choice, choiceStatusStyle(choice.qq_ansIndex, pickedIndex)],
      textStyle: [styles.choiceText, isMarked ? styles.choiceTextMarked : styles.choiceTextPlain],
      circleStyle: [
        styles.circle,
        isMarked ? styles.circleMarked : styles.circlePlain,
        isPicked && styles.circlePicked
      ],
      accessibilityState: { checked: isPicked, disabled: isAnswered }
    }
  })

  return (
    <View style={styles.panel}>
      <Text style={styles.detail}>{qq_detail}</Text>
      {buttons.map(button => (
        <Pressable
          key={button.choice.qq_ansIndex}
          onPress={() => onPick(button.choice.qq_ansIndex)}
          disabled={isAnswered}
          style={button.style}
          accessibilityRole='radio'
          accessibilityState={button.accessibilityState}
        >
          <View style={button.circleStyle} />
          <Text style={button.textStyle}>{button.choice.text}</Text>
        </Pressable>
      ))}
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  choiceStatusStyle — background for one answer button
//  Params:  qq_ansIndex — the answer's position in qq_ans (0 = correct)
//           pickedIndex — the picked answer's position, or null before answering
//  Returns: green for the correct answer and red for a wrong pick once answered; otherwise
//           the plain style
//----------------------------------------------------------------------------------------------
function choiceStatusStyle(qq_ansIndex: number, pickedIndex: number | null) {
  let style = styles.choiceOpen
  if (pickedIndex !== null) {
    if (qq_ansIndex === 0) style = styles.choiceCorrect
    else if (qq_ansIndex === pickedIndex) style = styles.choiceWrong
    else style = styles.choiceOther
  }
  return style
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#86efac',
    backgroundColor: '#f0fdf4',
    padding: 10,
    gap: 8
  },
  detail: { fontFamily: APP_FONTS.bold, fontSize: 16, color: '#b91c1c' },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  choiceOpen: { backgroundColor: '#ffffff', borderColor: '#9ca3af' },
  choiceCorrect: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  choiceWrong: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  choiceOther: { backgroundColor: '#f3f4f6', borderColor: '#e5e7eb' },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 1.5
  },
  circlePlain: { borderColor: '#4b5563', backgroundColor: '#ffffff' },
  circleMarked: { borderColor: '#ffffff' },
  circlePicked: { backgroundColor: '#ffffff' },
  choiceText: { flex: 1, fontFamily: APP_FONTS.regular, fontSize: 16 },
  choiceTextPlain: { color: '#111827' },
  choiceTextMarked: { color: '#ffffff', fontFamily: APP_FONTS.bold }
})
