import api from '../../api/axios'
import type {
  LoginApiResponse,
  LoginPayload,
  LoginResponse,
} from '../types/auth.types'

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const response = await api.post<LoginApiResponse>('/auth/login', payload)
    return response.data.data
  },
}
