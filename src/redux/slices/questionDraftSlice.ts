import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { McqQuestionDraft, QuestionDraftState } from '../types/question.types'

const initialState: QuestionDraftState = {
  testId: null,
  drafts: {},
  questionIds: {},
}

const questionDraftSlice = createSlice({
  name: 'questionDraft',
  initialState,
  reducers: {
    initForTest(state, action: PayloadAction<{ testId: string }>) {
      if (state.testId !== action.payload.testId) {
        state.testId = action.payload.testId
        state.drafts = {}
        state.questionIds = {}
      }
    },
    loadTestQuestions(
      state,
      action: PayloadAction<{
        testId: string
        drafts: Record<number, McqQuestionDraft>
        questionIds: Record<number, string>
      }>,
    ) {
      state.testId = action.payload.testId
      state.drafts = action.payload.drafts
      state.questionIds = action.payload.questionIds
    },
    setQuestionIds(state, action: PayloadAction<Record<number, string>>) {
      state.questionIds = action.payload
    },
    upsertDraft(
      state,
      action: PayloadAction<{ questionNumber: number; draft: McqQuestionDraft }>,
    ) {
      const { questionNumber, draft } = action.payload
      state.drafts[questionNumber] = draft
    },
    clearQuestionDrafts(state) {
      state.drafts = {}
    },
    resetDrafts(state) {
      state.testId = null
      state.drafts = {}
      state.questionIds = {}
    },
  },
})

export const {
  initForTest,
  loadTestQuestions,
  upsertDraft,
  setQuestionIds,
  clearQuestionDrafts,
  resetDrafts,
} = questionDraftSlice.actions
export default questionDraftSlice.reducer
