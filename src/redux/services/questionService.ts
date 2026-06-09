import api from '../../api/axios'
import type { FetchQuestionApiResponse } from '../../pages/test-creation/test.types'
import type {
  BulkQuestionApiItem,
  BulkQuestionsApiResponse,
  McqQuestionDraft,
} from '../types/question.types'
import { getOrderedQuestionIds } from '../types/testCreation.types'

/** Maps app draft fields to DB columns (questions table has no topic/sub-topic columns). */
export function toBulkQuestionApiItem(draft: McqQuestionDraft): BulkQuestionApiItem {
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
    subject: draft.subject,
  }
}

function readId(value: unknown): string | null {
  if (typeof value === 'string' && value.length > 0) return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'string' && id.length > 0 ? id : null
  }
  return null
}

export function extractQuestionIdsFromBulkResponse(response: BulkQuestionsApiResponse): string[] {
  const { data } = response

  if (!data) return []

  if (Array.isArray(data)) {
    return data.map(readId).filter((id): id is string => id !== null)
  }

  if (typeof data === 'object') {
    const record = data as Record<string, unknown>
    const nested = record.questions ?? record.created ?? record.items

    if (Array.isArray(nested)) {
      return nested.map(readId).filter((id): id is string => id !== null)
    }
  }

  return []
}

export function draftsToBulkApiList(
  questionDrafts: Record<number, McqQuestionDraft>,
): BulkQuestionApiItem[] {
  return Object.keys(questionDrafts)
    .map((key) => Number(key))
    .sort((a, b) => a - b)
    .map((num) => questionDrafts[num])
    .filter((question): question is McqQuestionDraft => Boolean(question))
    .map(toBulkQuestionApiItem)
}

export const questionService = {
  async fetchQuestionById(questionId: string) {
    const response = await api.get<FetchQuestionApiResponse>(`/questions/${questionId}`)
    return response.data
  },

  async createBulk(questions: BulkQuestionApiItem[]) {
    const response = await api.post<BulkQuestionsApiResponse>('/questions/bulk', { questions })
    return response.data
  },

  async createBulkFromDrafts(
    questionDrafts: Record<number, McqQuestionDraft>,
    requiredCount: number,
  ): Promise<string[]> {
    const bulkResponse = await this.createBulk(draftsToBulkApiList(questionDrafts))
    const questionIds = extractQuestionIdsFromBulkResponse(bulkResponse)

    if (questionIds.length !== requiredCount) {
      throw new Error(
        bulkResponse.message ||
          'Questions were created but returned IDs could not be read. Please try again.',
      )
    }

    return questionIds
  },

  async putQuestion(questionId: string, payload: BulkQuestionApiItem) {
    const response = await api.put<FetchQuestionApiResponse>(`/questions/${questionId}`, payload)
    return response.data
  },

  async putFromDrafts(
    questionDrafts: Record<number, McqQuestionDraft>,
    questionIds: Record<number, string>,
  ): Promise<string[]> {
    const numbers = [
      ...new Set([
        ...Object.keys(questionDrafts).map(Number),
        ...Object.keys(questionIds).map(Number),
      ]),
    ].sort((a, b) => a - b)

    const updates = numbers
      .filter((questionNumber) => questionIds[questionNumber] && questionDrafts[questionNumber])
      .map((questionNumber) =>
        this.putQuestion(
          questionIds[questionNumber],
          toBulkQuestionApiItem(questionDrafts[questionNumber]),
        ),
      )

    if (updates.length > 0) {
      await Promise.all(updates)
    }

    return getOrderedQuestionIds(questionDrafts, questionIds)
  },
}
