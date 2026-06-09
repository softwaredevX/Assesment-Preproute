import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MainLayout from '../../components/layout/MainLayout'
import TestCard from '../../components/dashboard/TestCard'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import { deleteTestThunk, fetchTestsThunk } from '../../redux/thunks/testsThunks'
import type { CreatedTest } from '../test-creation/test.types'

function Dashboard() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { tests, isLoading, error } = useAppSelector((state) => state.tests)
  const [searchQuery, setSearchQuery] = useState('')
  const [testToDelete, setTestToDelete] = useState<CreatedTest | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const filteredTests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return tests

    return tests.filter((test) => test.name.toLowerCase().includes(query))
  }, [tests, searchQuery])

  const handleEditTest = (test: CreatedTest) => {
    navigate(`/test-creation/edit/${test.id}`)
  }

  const handleDeleteRequest = (test: CreatedTest) => {
    setDeleteError('')
    setTestToDelete(test)
  }

  const handleDeleteCancel = () => {
    if (isDeleting) return
    setTestToDelete(null)
    setDeleteError('')
  }

  const handleDeleteConfirm = async () => {
    if (!testToDelete) return

    setIsDeleting(true)
    setDeleteError('')

    try {
      await dispatch(deleteTestThunk(testToDelete.id)).unwrap()
      setTestToDelete(null)
    } catch (err) {
      setDeleteError(typeof err === 'string' ? err : 'Unable to delete test. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  useEffect(() => {
    void dispatch(fetchTestsThunk())
  }, [dispatch])

  return (
    <MainLayout breadcrumb="">
      <div className="mb-4 min-w-0">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-[#2f3643]">All Tests</h1>
            <p className="mt-1 text-sm text-[#5e6779]">
              {isLoading
                ? 'Loading tests…'
                : searchQuery.trim()
                  ? `${filteredTests.length} of ${tests.length} test${tests.length === 1 ? '' : 's'}`
                  : `${tests.length} test${tests.length === 1 ? '' : 's'} found`}
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="dashboard-test-search" className="sr-only">
              Search tests by name
            </label>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8b95a8]"
            >
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.25" />
              <path
                d="M10.5 10.5L13.5 13.5"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
            <input
              id="dashboard-test-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by test name..."
              className="h-10 w-full rounded-md border border-[#d6dbe8] bg-white py-2 pl-9 pr-3 text-sm text-[#2f3643] placeholder:text-[#a0a8b8] focus:border-[#1b3a8c] focus:outline-none focus:ring-2 focus:ring-[#1b3a8c]/15"
            />
          </div>
        </div>
      </div>

      {error && (
        <div
          className="mb-4 rounded-md border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]"
          role="alert"
        >
          {error}
        </div>
      )}

      {isLoading && (
        <div className="grid gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-lg border border-[#d6dbe8] bg-white"
              aria-hidden
            />
          ))}
        </div>
      )}

      {!isLoading && !error && tests.length === 0 && (
        <div className="rounded-md border border-[#d6dbe8] bg-white p-8 text-center">
          <p className="text-[#5e6779]">No tests yet. Create one from Test Creation.</p>
        </div>
      )}

      {!isLoading && tests.length > 0 && filteredTests.length === 0 && (
        <div className="rounded-md border border-[#d6dbe8] bg-white p-8 text-center">
          <p className="text-[#5e6779]">
            No tests match &ldquo;{searchQuery.trim()}&rdquo;. Try a different name.
          </p>
        </div>
      )}

      {!isLoading && filteredTests.length > 0 && (
        <div className="grid min-w-0 gap-5">
          {filteredTests.map((test) => (
            <TestCard
              key={test.id}
              test={test}
              onEdit={handleEditTest}
              onDelete={handleDeleteRequest}
            />
          ))}
        </div>
      )}

      {testToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-test-title"
        >
          <div className="w-full max-w-md rounded-lg border border-[#dbe1ee] bg-white p-6 shadow-lg">
            <h2 id="delete-test-title" className="text-lg font-semibold text-[#2f3643]">
              Delete test?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5e6779]">
              Are you sure you want to delete{' '}
              <span className="font-medium text-[#2f3643]">{testToDelete.name}</span>? This action
              cannot be undone.
            </p>
            {deleteError && (
              <p className="mt-3 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">
                {deleteError}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleDeleteCancel}
                disabled={isDeleting}
                className="h-10 rounded-md border border-[#d9dfec] bg-white px-5 text-sm font-medium text-[#434d5f] hover:bg-[#f8f9fc] disabled:opacity-70"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirm()}
                disabled={isDeleting}
                className="h-10 rounded-md bg-[#ef4444] px-5 text-sm font-semibold text-white hover:bg-[#dc2626] disabled:opacity-70"
              >
                {isDeleting ? 'Deleting...' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  )
}

export default Dashboard
