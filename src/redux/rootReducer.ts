import { combineReducers } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import questionDraftReducer from './slices/questionDraftSlice'
import testCreationReducer from './slices/testCreationSlice'
import testsReducer from './slices/testsSlice'

const rootReducer = combineReducers({
  auth: authReducer,
  questionDraft: questionDraftReducer,
  testCreation: testCreationReducer,
  tests: testsReducer,
})

export default rootReducer
