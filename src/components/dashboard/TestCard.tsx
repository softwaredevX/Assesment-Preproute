import type { ReactNode } from 'react'
import deleteIcon from '../../assets/delete.png'
import editIcon from '../../assets/edit.png'
import type { CreatedTest } from '../../pages/test-creation/test.types'

type TestCardProps = {
  test: CreatedTest
  onEdit?: (test: CreatedTest) => void
  onDelete?: (test: CreatedTest) => void
}

const difficultyStyles: Record<string, string> = {
  easy: 'bg-[#2db8a8] text-white',
  medium: 'bg-[#f59e0b] text-white',
  difficult: 'bg-[#ef4444] text-white',
  hard: 'bg-[#ef4444] text-white',
}

function formatType(type: string) {
  if (type === 'chapterwise') return 'Chapter Wise'
  if (type === 'mocktest' || type === 'mock_test') return 'Mock Test'
  if (type === 'pyq') return 'PYQ'
  return type.charAt(0).toUpperCase() + type.slice(1)
}

function formatDifficulty(difficulty: string) {
  if (difficulty === 'difficult') return 'Difficult'
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1)
}

function ChapterIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden className="shrink-0">
      <rect x="5" y="10" width="11" height="11" rx="2" fill="#7c6cf0" />
      <rect x="14" y="5" width="11" height="11" rx="2" fill="#f59e0b" />
      <rect x="16" y="14" width="11" height="11" rx="2" fill="#22c55e" />
    </svg>
  )
}

function BrainIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className="shrink-0">
      <path
        d="M7 2.5c-1.2 0-2.2.7-2.7 1.7-.3-.1-.6-.2-1-.2-1.4 0-2.5 1.1-2.5 2.5 0 .5.1 1 .4 1.4-.8.5-1.2 1.4-1.2 2.4 0 1.7 1.3 3 3 3h.2c.4.8 1.2 1.2 2.1 1.2.6 0 1.1-.2 1.5-.5.4.3.9.5 1.5.5.9 0 1.7-.4 2.1-1.2h.2c1.7 0 3-1.3 3-3 0-1-.4-1.9-1.2-2.4.3-.4.4-.9.4-1.4 0-1.4-1.1-2.5-2.5-2.5-.4 0-.7.1-1 .2C9.2 3.2 8.2 2.5 7 2.5Z"
        fill="currentColor"
      />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.25" />
      <path d="M8 4.5V8L10.5 9.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function QuestionsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
      <rect x="3" y="2.5" width="10" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M8 5.5v2M8 10h.01"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  )
}

function MarksIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
      <path d="M3 12V6" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M7 12V3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M11 12V8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function TopicPill({ label }: { label: string }) {
  return (
    <span className="inline-flex rounded-full border border-[#e5b84a] bg-white px-2.5 py-0.5 text-xs font-medium text-[#d4a012]">
      {label}
    </span>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-start gap-x-1.5 gap-y-1 text-sm leading-relaxed">
      <span className="shrink-0 text-[#a0a8b8]">{label} :</span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</div>
    </div>
  )
}

function StatSegment({
  icon,
  value,
  unit,
}: {
  icon: ReactNode
  value: number
  unit: string
}) {
  return (
    <div className="flex min-w-0 items-center justify-center gap-1 px-2 py-2 sm:gap-1.5 sm:px-3 sm:py-2.5">
      <span className="shrink-0 text-[#b0b8c4]">{icon}</span>
      <span className="truncate whitespace-nowrap text-[11px] sm:text-xs">
        <span className="font-semibold text-[#4b5563]">{value}</span> {unit}
      </span>
    </div>
  )
}

function StatsBar({ test }: { test: CreatedTest }) {
  return (
    <div className="grid w-full max-w-[280px] shrink-0 grid-cols-3 divide-x divide-[#d6dbe8] overflow-hidden rounded-md border border-[#d6dbe8] bg-white text-[#8b95a8] sm:max-w-none sm:w-auto">
      <StatSegment icon={<ClockIcon />} value={test.total_time} unit="Min" />
      <StatSegment icon={<QuestionsIcon />} value={test.total_questions} unit="Q's" />
      <StatSegment icon={<MarksIcon />} value={test.total_marks} unit="Marks" />
    </div>
  )
}

function TestCard({ test, onEdit, onDelete }: TestCardProps) {
  const difficultyClass =
    difficultyStyles[test.difficulty.toLowerCase()] ?? 'bg-[#2db8a8] text-white'
  const topics = test.topics ?? []
  const subTopics = test.sub_topics ?? []

  return (
    <article className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#d6dbe8] bg-white p-4 sm:p-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <span className="shrink-0 rounded-full bg-[#1b3a8c] px-3 py-1 text-xs font-medium text-white">
          {formatType(test.type)}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(test)}
              className="transition-opacity hover:opacity-80"
              aria-label={`Edit ${test.name}`}
            >
              <img src={editIcon} alt="" aria-hidden className="h-[18px] w-[18px]" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(test)}
              className="transition-opacity hover:opacity-80"
              aria-label={`Delete ${test.name}`}
            >
              <img src={deleteIcon} alt="" aria-hidden className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ChapterIcon />
          <h2 className="min-w-0 truncate text-base font-bold text-[#2f3643] sm:text-lg">
            {test.name}
          </h2>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${difficultyClass}`}
        >
          <BrainIcon />
          {formatDifficulty(test.difficulty)}
        </span>
      </div>

      <div className="mt-4 min-w-0 space-y-2">
        <DetailRow label="Subject">
          <span className="break-words font-medium text-[#4b5563]">{test.subject}</span>
        </DetailRow>

        <DetailRow label="Topic">
          {topics.length > 0 ? (
            topics.map((topic) => <TopicPill key={topic} label={topic} />)
          ) : (
            <span className="font-medium text-[#4b5563]">—</span>
          )}
        </DetailRow>

        <DetailRow label="Sub Topic">
          {subTopics.length > 0 ? (
            subTopics.map((subTopic) => <TopicPill key={subTopic} label={subTopic} />)
          ) : (
            <span className="font-medium text-[#4b5563]">—</span>
          )}
        </DetailRow>
      </div>

      <div className="mt-4 flex min-w-0 justify-end">
        <StatsBar test={test} />
      </div>
    </article>
  )
}

export default TestCard
