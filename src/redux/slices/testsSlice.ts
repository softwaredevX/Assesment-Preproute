import { createSlice } from '@reduxjs/toolkit'
import { deleteTestThunk, fetchTestsThunk } from '../thunks/testsThunks'
import type { TestsState } from '../types/tests.types'

const initialState: TestsState = {
  tests: [],
  isLoading: false,
  error: null,
}

const testsSlice = createSlice({
  name: 'tests',
  initialState,
  reducers: {
    clearTestsError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTestsThunk.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchTestsThunk.fulfilled, (state, action) => {
        state.isLoading = false
        state.tests = action.payload
      })
      .addCase(fetchTestsThunk.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? 'Failed to fetch tests'
      })
      .addCase(deleteTestThunk.fulfilled, (state, action) => {
        state.tests = state.tests.filter((test) => test.id !== action.payload)
      })
  },
})

export const { clearTestsError } = testsSlice.actions
export default testsSlice.reducer
