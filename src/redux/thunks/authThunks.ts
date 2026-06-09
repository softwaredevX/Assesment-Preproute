import { createAsyncThunk } from '@reduxjs/toolkit'
import { authService } from '../services/authService'
import type { LoginPayload, LoginResponse } from '../types/auth.types'

export const loginThunk = createAsyncThunk<
  LoginResponse,
  LoginPayload,
  { rejectValue: string }
>('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const data = await authService.login(payload)
    return data
  } catch (error) {
    const fallbackMessage = 'Unable to login. Please try again.'

    if (error instanceof Error) {
      return rejectWithValue(error.message || fallbackMessage)
    }

    return rejectWithValue(fallbackMessage)
  }
})
