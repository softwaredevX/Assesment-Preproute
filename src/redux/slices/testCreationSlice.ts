import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  PublishSettingsDraft,
  TestCreationState,
  TestFormDraft,
} from '../types/testCreation.types'

const initialState: TestCreationState = {
  draft: null,
  publishSettings: null,
  isEditMode: false,
}

const testCreationSlice = createSlice({
  name: 'testCreation',
  initialState,
  reducers: {
    saveTestDraft(state, action: PayloadAction<TestFormDraft>) {
      state.draft = action.payload
    },
    setEditMode(state, action: PayloadAction<boolean>) {
      state.isEditMode = action.payload
    },
    resetTestDraft(state) {
      state.draft = null
      state.publishSettings = null
      state.isEditMode = false
    },
    savePublishSettings(state, action: PayloadAction<PublishSettingsDraft>) {
      state.publishSettings = action.payload
    },
    resetPublishSettings(state) {
      state.publishSettings = null
    },
  },
})

export const {
  saveTestDraft,
  setEditMode,
  resetTestDraft,
  savePublishSettings,
  resetPublishSettings,
} = testCreationSlice.actions
export default testCreationSlice.reducer
