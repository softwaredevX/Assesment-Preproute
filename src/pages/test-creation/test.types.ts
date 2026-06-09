export type CreatedTest = {
  id: string
  name: string
  type: string
  subject: string
  topics: string[]
  sub_topics: string[]
  questions: unknown
  correct_marks: number
  wrong_marks: number
  unattempt_marks: number
  difficulty: string
  total_marks: number
  total_time: number
  total_questions: number
  status: string
  slot?: string | null
  hidden_from_moderator?: boolean | null
  created_by?: number
  created_at?: string
  updated_by?: number | null
  updated_at?: string | null
  paragraph_question?: unknown
  scheduled_date?: string | null
  expiry_date?: string | null
}

export type QuestionCreationMeta = {
  subjectName: string
  topicNames: string[]
  subTopicNames: string[]
  typeLabel: string
}

export type QuestionCreationLocationState = {
  test: CreatedTest
  meta: QuestionCreationMeta
}

export type TestStatus = 'live' | 'unpublished' | 'scheduled' | 'expired' | 'draft'

export type CreateTestQuestion = {
  type: string
  question: string
  option1: string
  option2: string
  option3: string
  option4: string
  correct_option: string
  explanation: string
  difficulty: string
  test_id?: string
  subject: string
  topic_id: string
  sub_topic_id: string
}

export type DraftExitTestPayload = {
  name: string
  type: string
  subject: string
  topics: string[]
  sub_topics: string[]
  correct_marks: number
  wrong_marks: number
  unattempt_marks: number
  difficulty: string
  total_time: number
  total_marks: number
  total_questions: number
  status: 'draft'
}

export type CreateTestPayload = {
  name: string
  type: string
  subject: string
  topics: string[]
  sub_topics: string[]
  questions: string[]
  correct_marks: number
  unattempt_marks: number
  wrong_marks: number
  difficulty: string
  total_marks: number
  total_time: number
  total_questions: number
  slot: number
  hidden_from_moderator: boolean
  created_by: number | null
  created_at: string
  updated_by: null
  updated_at: null
  paragraph_question: unknown[]
  status: TestStatus | null
  scheduled_date: string
  expiry_date: string | null
}

export type PutTestPayload = {
  name: string
  type: string
  subject: string
  topics: string[]
  sub_topics: string[]
  questions: string[]
  correct_marks: number
  wrong_marks: number
  unattempt_marks: number
  difficulty: string
  total_time: number
  total_marks: number
  total_questions: number
  status: TestStatus
}

export type CreateTestApiResponse = {
  status: string
  message: string
  data: CreatedTest
}

export type FetchTestsApiResponse = {
  status: string
  message: string
  data: CreatedTest[]
}

export type FetchTestApiResponse = {
  status: string
  message: string
  data: CreatedTest
}

export type DeleteTestApiResponse = {
  status: string
  message: string
}

export type FetchedQuestion = {
  id: string
  type: 'mcq'
  question: string
  option1: string
  option2: string
  option3: string
  option4: string
  correct_option: 'option1' | 'option2' | 'option3' | 'option4'
  explanation: string
  difficulty: string
  paragraph: unknown
  media_url: string | null
  created_by: number | null
  created_at: string
  updated_by: number | null
  updated_at: string | null
  test_id: string
  category: string | null
  subject: string
  topic: string | null
  sub_topic: string | null
}

export type FetchQuestionApiResponse = {
  status: string
  message: string
  data: FetchedQuestion
}
