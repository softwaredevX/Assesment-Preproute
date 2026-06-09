export type LoginPayload = {
  userId: string
  password: string
}

export type AuthUser = {
  id: string
  userId: string
  name: string
  role: string
  subrole: string
  phone: string
  joiningDate: string
  endDate: string
  lastActive: string
  payment: boolean
}

export type LoginResponse = {
  token: string
  user: AuthUser
}

export type LoginApiResponse = {
  status: string
  message: string
  data: LoginResponse
}

export type AuthState = {
  isLoading: boolean
  isAuthenticated: boolean
  token: string | null
  user: LoginResponse['user'] | null
  error: string | null
}
