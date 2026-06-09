import type { AxiosInstance } from 'axios'
import type { CreatedTest, FetchedQuestion } from './test.types'
import type { DifficultyLabel, TestFormDraft, TestTypeLabel } from '../../redux/types/testCreation.types'
import type { TestStatus } from './test.types'
import type { McqQuestionDraft } from '../../redux/types/question.types'

type SubjectOption = { id: string; name: string }
export type TopicOption = { id: string; name: string; subject_id: string }
export type SubTopicOption = { id: string; name: string; topic_id: string }

export type ResolvedEditTestData = {
  draft: TestFormDraft
  topics: TopicOption[]
  subTopics: SubTopicOption[]
}

export function apiTypeToLabel(type: string): TestTypeLabel {
  const normalized = type.toLowerCase().replace(/[_\s-]/g, '')
  if (normalized === 'pyq') return 'PYQ'
  if (normalized.includes('mock')) return 'Mock Test'
  return 'Chapter Wise'
}

export function apiDifficultyToLabel(difficulty: string): DifficultyLabel {
  const normalized = difficulty.toLowerCase()
  if (normalized === 'medium') return 'Medium'
  if (normalized === 'difficult' || normalized === 'hard') return 'Difficult'
  return 'Easy'
}

export function normalizeQuestionDifficulty(difficulty: string): McqQuestionDraft['difficulty'] {
  const normalized = difficulty.toLowerCase()
  if (normalized === 'hard' || normalized === 'difficult') return 'difficult'
  if (normalized === 'medium') return 'medium'
  return 'easy'
}

export function extractQuestionIds(questions: unknown): string[] {
  if (!Array.isArray(questions)) return []
  return questions.filter((id): id is string => typeof id === 'string' && id.length > 0)
}

export function mapApiQuestionToDraft(
  question: FetchedQuestion,
  testId: string,
  subjectId: string,
  topicId: string,
  subTopicId: string,
): McqQuestionDraft {
  return {
    type: 'mcq',
    question: question.question,
    option1: question.option1,
    option2: question.option2,
    option3: question.option3,
    option4: question.option4,
    correct_option: question.correct_option,
    explanation: question.explanation ?? '',
    difficulty: normalizeQuestionDifficulty(question.difficulty),
    test_id: testId,
    subject: subjectId,
    topic_id: topicId,
    sub_topic_id: subTopicId,
  }
}

function resolveTopicId(topics: TopicOption[], value: string): TopicOption | undefined {
  if (!value) return undefined
  return (
    topics.find((entry) => entry.id === value) ??
    topics.find((entry) => entry.name.toLowerCase() === value.toLowerCase())
  )
}

function resolveSubTopicId(subTopics: SubTopicOption[], value: string): SubTopicOption | undefined {
  if (!value) return undefined
  return (
    subTopics.find((entry) => entry.id === value) ??
    subTopics.find((entry) => entry.name.toLowerCase() === value.toLowerCase())
  )
}

export async function buildTestFormDraftFromApi(
  test: CreatedTest,
  subjects: SubjectOption[],
  apiClient: AxiosInstance,
): Promise<ResolvedEditTestData> {
  const subject =
    subjects.find((entry) => entry.name.toLowerCase() === test.subject.toLowerCase()) ??
    subjects.find((entry) => entry.id === test.subject)

  const subjectId = subject?.id ?? ''
  const subjectName = subject?.name ?? test.subject

  let topics: TopicOption[] = []
  let subTopics: SubTopicOption[] = []
  let topicId = ''
  let topicName = test.topics?.[0] ?? ''
  let subTopicId = ''
  let subTopicName = test.sub_topics?.[0] ?? ''

  if (subjectId) {
    const topicsResponse = await apiClient.get<{ data: TopicOption[] }>(
      `/topics/subject/${subjectId}`,
    )
    topics = topicsResponse.data.data

    const topic = resolveTopicId(topics, topicName)
    topicId = topic?.id ?? ''
    topicName = topic?.name ?? topicName

    if (topicId) {
      const subTopicsResponse = await apiClient.get<{ data: SubTopicOption[] }>(
        `/sub-topics/topic/${topicId}`,
      )
      subTopics = subTopicsResponse.data.data

      const subTopic = resolveSubTopicId(subTopics, subTopicName)
      subTopicId = subTopic?.id ?? ''
      subTopicName = subTopic?.name ?? subTopicName
    }
  }

  return {
    draft: {
      id: test.id,
      selectedType: apiTypeToLabel(test.type),
      difficulty: apiDifficultyToLabel(test.difficulty),
      selectedSubject: subjectId,
      selectedTopic: topicId,
      selectedSubTopic: subTopicId,
      testName: test.name,
      duration: String(test.total_time),
      wrongMarks: String(test.wrong_marks),
      unattemptMarks: String(test.unattempt_marks),
      correctMarks: String(test.correct_marks),
      totalQuestions: String(test.total_questions),
      totalMarks: String(test.total_marks),
      subjectName,
      topicName,
      subTopicName,
      status: test.status as TestStatus,
    },
    topics,
    subTopics,
  }
}
