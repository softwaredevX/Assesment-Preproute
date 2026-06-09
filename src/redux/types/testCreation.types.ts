import type {
  CreateTestPayload,
  CreateTestQuestion,
  CreatedTest,
  DraftExitTestPayload,
  PutTestPayload,
  QuestionCreationMeta,
  TestStatus,
} from '../../pages/test-creation/test.types'
import type { McqQuestionDraft } from './question.types'

export type TestTypeLabel = 'Chapter Wise' | 'PYQ' | 'Mock Test'
export type DifficultyLabel = 'Easy' | 'Medium' | 'Difficult'

export type TestFormDraft = {
  id: string
  selectedType: TestTypeLabel
  difficulty: DifficultyLabel
  selectedSubject: string
  selectedTopic: string
  selectedSubTopic: string
  testName: string
  duration: string
  wrongMarks: string
  unattemptMarks: string
  correctMarks: string
  totalQuestions: string
  totalMarks: string
  subjectName: string
  topicName: string
  subTopicName: string
  status?: TestStatus
}

export type PublishMode = 'publish_now' | 'schedule_publish'

export type LiveUntilOption =
  | 'always_available'
  | '1_week'
  | '2_weeks'
  | '3_weeks'
  | '1_month'
  | 'custom'

export type PublishSettingsDraft = {
  publishMode: PublishMode
  liveUntil: LiveUntilOption
  customEndDate: string
  customEndTime: string
  scheduledPublishDate: string
  scheduledPublishTime: string
}

export type TestCreationState = {
  draft: TestFormDraft | null
  publishSettings: PublishSettingsDraft | null
  isEditMode: boolean
}

export function getApiTypeValue(selectedType: TestTypeLabel): string {
  if (selectedType === 'PYQ') return 'pyq'
  if (selectedType === 'Mock Test') return 'mock_test'
  return 'chapterwise'
}

export function getCreateTestTypeValue(selectedType: TestTypeLabel): string {
  if (selectedType === 'PYQ') return 'pyq'
  if (selectedType === 'Mock Test') return 'mock'
  return 'chapterwise'
}

function toIsoDateTime(date: string, time: string): string | null {
  if (!date || !time) return null
  const parsed = new Date(`${date}T${time}`)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString()
}

function addDays(base: Date, days: number): string {
  const result = new Date(base)
  result.setDate(result.getDate() + days)
  return result.toISOString()
}

function getExpiryDate(settings: PublishSettingsDraft): string | null {
  const now = new Date()

  switch (settings.liveUntil) {
    case 'always_available':
      return null
    case '1_week':
      return addDays(now, 7)
    case '2_weeks':
      return addDays(now, 14)
    case '3_weeks':
      return addDays(now, 21)
    case '1_month':
      return addDays(now, 30)
    case 'custom':
      return toIsoDateTime(settings.customEndDate, settings.customEndTime)
    default:
      return null
  }
}

export function getStatusFromPublishMode(publishMode: PublishMode): TestStatus {
  return publishMode === 'publish_now' ? 'live' : 'unpublished'
}

function mapQuestionDraftToApi(draft: McqQuestionDraft): CreateTestQuestion {
  return {
    type: draft.type,
    question: draft.question,
    option1: draft.option1,
    option2: draft.option2,
    option3: draft.option3,
    option4: draft.option4,
    correct_option: draft.correct_option,
    explanation: draft.explanation,
    difficulty: draft.difficulty,
    test_id: draft.test_id,
    subject: draft.subject,
    topic_id: draft.topic_id,
    sub_topic_id: draft.sub_topic_id,
  }
}

export function collectQuestionsFromDrafts(
  questionDrafts: Record<number, McqQuestionDraft>,
): CreateTestQuestion[] {
  return Object.keys(questionDrafts)
    .map((key) => Number(key))
    .sort((a, b) => a - b)
    .map((num) => questionDrafts[num])
    .filter((question): question is McqQuestionDraft => Boolean(question))
    .map(mapQuestionDraftToApi)
}

export function getOrderedQuestionIds(
  questionDrafts: Record<number, McqQuestionDraft>,
  storedIds: Record<number, string>,
): string[] {
  const questionNumbers =
    Object.keys(questionDrafts).length > 0
      ? Object.keys(questionDrafts).map((key) => Number(key))
      : Object.keys(storedIds).map((key) => Number(key))

  return questionNumbers
    .sort((a, b) => a - b)
    .map((num) => storedIds[num])
    .filter((id): id is string => Boolean(id))
}

export function mapQuestionIdsByNumber(
  questionDrafts: Record<number, McqQuestionDraft>,
  questionIds: string[],
): Record<number, string> {
  const numbers = Object.keys(questionDrafts)
    .map((key) => Number(key))
    .sort((a, b) => a - b)

  return numbers.reduce<Record<number, string>>((acc, questionNumber, index) => {
    const id = questionIds[index]
    if (id) acc[questionNumber] = id
    return acc
  }, {})
}

export function buildDraftExitTestPayload(draft: TestFormDraft): DraftExitTestPayload {
  return {
    name: draft.testName.trim(),
    type: getCreateTestTypeValue(draft.selectedType),
    subject: draft.selectedSubject,
    topics: draft.selectedTopic ? [draft.selectedTopic] : [],
    sub_topics: draft.selectedSubTopic ? [draft.selectedSubTopic] : [],
    correct_marks: Number(draft.correctMarks),
    wrong_marks: Number(draft.wrongMarks),
    unattempt_marks: Number(draft.unattemptMarks),
    difficulty: draft.difficulty.toLowerCase(),
    total_time: Number(draft.duration),
    total_marks: Number(draft.totalMarks),
    total_questions: Number(draft.totalQuestions),
    status: 'draft',
  }
}

export function buildPutTestPayload(
  draft: TestFormDraft,
  questionIds: string[],
  status?: TestStatus,
): PutTestPayload {
  const base = buildDraftExitTestPayload(draft)

  return {
    ...base,
    questions: questionIds,
    status: status ?? draft.status ?? base.status,
  }
}

export function buildEditExitTestPayload(
  draft: TestFormDraft,
  questionIds: string[],
): PutTestPayload {
  return buildPutTestPayload(draft, questionIds)
}

export function buildCreateTestPayload(
  draft: TestFormDraft,
  settings: PublishSettingsDraft,
  createdBy: number | null,
  questionIds: string[],
): CreateTestPayload {
  const scheduledDate =
    settings.publishMode === 'schedule_publish'
      ? toIsoDateTime(settings.scheduledPublishDate, settings.scheduledPublishTime)
      : new Date().toISOString()

  if (!scheduledDate) {
    throw new Error('Scheduled date is required for test creation')
  }

  return {
    name: draft.testName.trim(),
    type: getCreateTestTypeValue(draft.selectedType),
    subject: draft.selectedSubject,
    topics: draft.selectedTopic ? [draft.selectedTopic] : [],
    sub_topics: draft.selectedSubTopic ? [draft.selectedSubTopic] : [],
    questions: questionIds,
    correct_marks: Number(draft.correctMarks),
    unattempt_marks: Number(draft.unattemptMarks),
    wrong_marks: Number(draft.wrongMarks),
    difficulty: draft.difficulty.toLowerCase(),
    total_marks: Number(draft.totalMarks),
    total_time: Number(draft.duration),
    total_questions: Number(draft.totalQuestions),
    slot: 0,
    hidden_from_moderator: false,
    created_by: createdBy,
    created_at: new Date().toISOString(),
    updated_by: null,
    updated_at: null,
    paragraph_question: [],
    status: getStatusFromPublishMode(settings.publishMode),
    scheduled_date: scheduledDate,
    expiry_date: getExpiryDate(settings),
  }
}

export function buildCreatedTestFromDraft(draft: TestFormDraft): CreatedTest {
  return {
    id: draft.id,
    name: draft.testName.trim(),
    type: getApiTypeValue(draft.selectedType),
    subject: draft.selectedSubject,
    topics: draft.selectedTopic ? [draft.selectedTopic] : [],
    sub_topics: draft.selectedSubTopic ? [draft.selectedSubTopic] : [],
    questions: null,
    correct_marks: Number(draft.correctMarks),
    wrong_marks: Number(draft.wrongMarks),
    unattempt_marks: Number(draft.unattemptMarks),
    difficulty: draft.difficulty.toLowerCase(),
    total_time: Number(draft.duration),
    total_marks: Number(draft.totalMarks),
    total_questions: Number(draft.totalQuestions),
    status: 'draft',
  }
}

export function buildMetaFromDraft(draft: TestFormDraft): QuestionCreationMeta {
  return {
    subjectName: draft.subjectName,
    topicNames: draft.topicName ? [draft.topicName] : [],
    subTopicNames: draft.subTopicName ? [draft.subTopicName] : [],
    typeLabel: draft.selectedType,
  }
}
