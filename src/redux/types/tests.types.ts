import type { CreatedTest } from '../../pages/test-creation/test.types'

export type TestsState = {
  tests: CreatedTest[]
  isLoading: boolean
  error: string | null
}
