import { createAsyncThunk } from '@reduxjs/toolkit'
import { testService } from '../services/testService'
import type { CreatedTest } from '../../pages/test-creation/test.types'

export const fetchTestsThunk = createAsyncThunk<
  CreatedTest[],
  void,
  { rejectValue: string }
>('tests/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const response = await testService.fetchTests()
    return response.data
  } catch (error) {
    const fallbackMessage = 'Unable to load tests. Please try again.'

    if (error instanceof Error) {
      return rejectWithValue(error.message || fallbackMessage)
    }

    return rejectWithValue(fallbackMessage)
  }
})

export const deleteTestThunk = createAsyncThunk<string, string, { rejectValue: string }>(
  'tests/delete',
  async (testId, { rejectWithValue }) => {
    try {
      await testService.deleteTest(testId)
      return testId
    } catch (error) {
      const fallbackMessage = 'Unable to delete test. Please try again.'

      if (error instanceof Error) {
        return rejectWithValue(error.message || fallbackMessage)
      }

      return rejectWithValue(fallbackMessage)
    }
  },
)
