import { createSlice } from '@reduxjs/toolkit'
import { loginThunk } from '../thunks/authThunks'
import type { AuthState, AuthUser } from '../types/auth.types'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'

function loadPersistedAuth(): Pick<AuthState, 'isAuthenticated' | 'token' | 'user'> {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) {
    return { isAuthenticated: false, token: null, user: null }
  }

  try {
    const raw = localStorage.getItem(USER_KEY)
    const user = raw ? (JSON.parse(raw) as AuthUser) : null
    return { isAuthenticated: true, token, user }
  } catch {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    return { isAuthenticated: false, token: null, user: null }
  }
}

const initialState: AuthState = {
  isLoading: false,
  error: null,
  ...loadPersistedAuth(),
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.isAuthenticated = false
      state.token = null
      state.user = null
      state.error = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.isLoading = false
        state.isAuthenticated = true
        state.token = action.payload.token
        state.user = action.payload.user
        localStorage.setItem(TOKEN_KEY, action.payload.token)
        localStorage.setItem(USER_KEY, JSON.stringify(action.payload.user))
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? 'Login failed'
      })
  },
})

export const { logout } = authSlice.actions
export default authSlice.reducer
