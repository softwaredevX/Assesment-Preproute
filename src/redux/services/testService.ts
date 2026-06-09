import api from '../../api/axios'
import type {
  CreateTestApiResponse,
  CreateTestPayload,
  DeleteTestApiResponse,
  DraftExitTestPayload,
  FetchTestApiResponse,
  FetchTestsApiResponse,
  PutTestPayload,
} from '../../pages/test-creation/test.types'

export const testService = {
  async createTest(payload: CreateTestPayload | DraftExitTestPayload) {
    const response = await api.post<CreateTestApiResponse>('/tests', payload)
    return response.data
  },

  async putTest(testId: string, payload: PutTestPayload) {
    const response = await api.put<CreateTestApiResponse>(`/tests/${testId}`, payload)
    return response.data
  },

  async fetchTests() {
    const response = await api.get<FetchTestsApiResponse>('/tests')
    return response.data
  },

  async fetchTestById(testId: string) {
    const response = await api.get<FetchTestApiResponse>(`/tests/${testId}`)
    return response.data
  },

  async deleteTest(testId: string) {
    const response = await api.delete<DeleteTestApiResponse>(`/tests/${testId}`)
    return response.data
  },
}
