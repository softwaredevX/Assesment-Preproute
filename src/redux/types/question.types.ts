export type McqQuestionDraft = {
  type: 'mcq'
  question: string
  option1: string
  option2: string
  option3: string
  option4: string
  correct_option: 'option1' | 'option2' | 'option3' | 'option4'
  explanation: string
  difficulty: 'easy' | 'medium' | 'difficult'
  test_id: string
  subject: string
  topic_id: string
  sub_topic_id: string
}

/** Shape expected by POST /questions/bulk (MCQ fields + subject only; topic/sub-topic live on tests). */
export type BulkQuestionApiItem = {
  type: 'mcq'
  question: string
  option1: string
  option2: string
  option3: string
  option4: string
  correct_option: McqQuestionDraft['correct_option']
  explanation: string
  difficulty: McqQuestionDraft['difficulty']
  subject: string
}

export type BulkQuestionsPayload = {
  questions: BulkQuestionApiItem[]
}

export type BulkQuestionsApiResponse = {
  status: string
  message: string
  data?: unknown
}

export type QuestionDraftState = {
  testId: string | null
  drafts: Record<number, McqQuestionDraft>
  questionIds: Record<number, string>
}
