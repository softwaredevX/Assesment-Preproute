import type { McqQuestionDraft } from '../../redux/types/question.types'
import { normalizeQuestionDifficulty } from './testEdit.utils'

export const MCQ_CSV_HEADERS = [
  'Question',
  'Option1',
  'Option2',
  'Option3',
  'Option4',
  'CorrectOption',
  'Solution',
  'Difficulty',
  'Topic',
  'SubTopic',
] as const

type NamedOption = { id: string; name: string }

export type McqCsvImportContext = {
  testId: string
  subjectId: string
  defaultTopicId: string
  defaultSubTopicId: string
  defaultDifficulty: McqQuestionDraft['difficulty']
  topicOptions: NamedOption[]
  subTopicOptions: NamedOption[]
  maxQuestions: number
}

export type McqCsvImportResult = {
  drafts: Record<number, McqQuestionDraft>
  importedCount: number
  warning?: string
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"'
        index += 1
      } else if (char === '"') {
        inQuotes = false
      } else {
        field += char
      }
      continue
    }

    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || (char === '\r' && next === '\n')) {
      row.push(field)
      if (row.some((cell) => cell.trim())) {
        rows.push(row)
      }
      row = []
      field = ''
      if (char === '\r') {
        index += 1
      }
    } else if (char !== '\r') {
      field += char
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.some((cell) => cell.trim())) {
      rows.push(row)
    }
  }

  return rows
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, '')
}

function buildHeaderIndex(headers: string[]): Record<string, number> {
  const index: Record<string, number> = {}

  headers.forEach((header, position) => {
    index[normalizeHeader(header)] = position
  })

  return index
}

function readCell(row: string[], headerIndex: Record<string, number>, key: string): string {
  const position = headerIndex[normalizeHeader(key)]
  if (position === undefined) return ''
  return row[position]?.trim() ?? ''
}

function resolveOptionId(
  options: NamedOption[],
  value: string,
  fallbackId: string,
): string {
  if (!value) return fallbackId

  const match =
    options.find((option) => option.id === value) ??
    options.find((option) => option.name.toLowerCase() === value.toLowerCase())

  return match?.id ?? fallbackId
}

function normalizeCorrectOption(value: string): McqQuestionDraft['correct_option'] | null {
  const normalized = value.trim().toLowerCase()

  if (normalized === '1' || normalized === 'option1') return 'option1'
  if (normalized === '2' || normalized === 'option2') return 'option2'
  if (normalized === '3' || normalized === 'option3') return 'option3'
  if (normalized === '4' || normalized === 'option4') return 'option4'

  return null
}

function rowsToObjects(rows: string[][]): { headers: string[]; dataRows: string[][] } {
  if (rows.length === 0) {
    return { headers: [], dataRows: [] }
  }

  const [headers, ...dataRows] = rows
  return { headers, dataRows }
}

export function buildMcqCsvTemplateContent(): string {
  const exampleRow = [
    'What is 2 + 2?',
    '3',
    '4',
    '5',
    '6',
    '2',
    '4 is the correct answer.',
    'easy',
    'Grammar',
    'Application',
  ]

  return [MCQ_CSV_HEADERS.join(','), exampleRow.map(escapeCsvField).join(',')].join('\n')
}

export function downloadMcqCsvTemplate(filename = 'mcq-questions-template.csv'): void {
  const content = buildMcqCsvTemplateContent()
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function parseMcqCsvText(
  csvText: string,
  context: McqCsvImportContext,
): McqCsvImportResult {
  const rows = parseCsv(csvText)
  const { headers, dataRows } = rowsToObjects(rows)

  if (headers.length === 0) {
    throw new Error('CSV file is empty.')
  }

  const headerIndex = buildHeaderIndex(headers)

  const requiredHeaders = ['Question', 'Option1', 'Option2', 'Option3', 'Option4', 'CorrectOption']
  const missingHeaders = requiredHeaders.filter(
    (header) => headerIndex[normalizeHeader(header)] === undefined,
  )

  if (missingHeaders.length > 0) {
    throw new Error(`Missing required columns: ${missingHeaders.join(', ')}`)
  }

  if (dataRows.length === 0) {
    throw new Error('CSV file has no question rows.')
  }

  if (dataRows.length > context.maxQuestions) {
    throw new Error(
      `CSV contains ${dataRows.length} questions, but this test only allows ${context.maxQuestions}.`,
    )
  }

  const drafts: Record<number, McqQuestionDraft> = {}
  const rowErrors: string[] = []

  dataRows.forEach((row, index) => {
    const rowNumber = index + 2
    const question = readCell(row, headerIndex, 'Question')
    const option1 = readCell(row, headerIndex, 'Option1')
    const option2 = readCell(row, headerIndex, 'Option2')
    const option3 = readCell(row, headerIndex, 'Option3')
    const option4 = readCell(row, headerIndex, 'Option4')
    const correctOption = normalizeCorrectOption(readCell(row, headerIndex, 'CorrectOption'))
    const solution = readCell(row, headerIndex, 'Solution')
    const difficultyValue = readCell(row, headerIndex, 'Difficulty')
    const topicValue = readCell(row, headerIndex, 'Topic')
    const subTopicValue = readCell(row, headerIndex, 'SubTopic')

    if (!question) {
      rowErrors.push(`Row ${rowNumber}: Question is required.`)
      return
    }

    if (!option1 || !option2 || !option3 || !option4) {
      rowErrors.push(`Row ${rowNumber}: All four options are required.`)
      return
    }

    if (!correctOption) {
      rowErrors.push(`Row ${rowNumber}: CorrectOption must be 1, 2, 3, 4, or option1-option4.`)
      return
    }

    drafts[index + 1] = {
      type: 'mcq',
      question,
      option1,
      option2,
      option3,
      option4,
      correct_option: correctOption,
      explanation: solution,
      difficulty: difficultyValue
        ? normalizeQuestionDifficulty(difficultyValue)
        : context.defaultDifficulty,
      test_id: context.testId,
      subject: context.subjectId,
      topic_id: resolveOptionId(context.topicOptions, topicValue, context.defaultTopicId),
      sub_topic_id: resolveOptionId(
        context.subTopicOptions,
        subTopicValue,
        context.defaultSubTopicId,
      ),
    }
  })

  if (rowErrors.length > 0) {
    throw new Error(rowErrors.slice(0, 5).join(' '))
  }

  const importedCount = Object.keys(drafts).length
  const warning =
    importedCount < context.maxQuestions
      ? `Imported ${importedCount} of ${context.maxQuestions} questions. Add the remaining questions manually or upload a complete CSV.`
      : undefined

  return { drafts, importedCount, warning }
}

export async function parseMcqCsvFile(
  file: File,
  context: McqCsvImportContext,
): Promise<McqCsvImportResult> {
  if (!file.name.toLowerCase().endsWith('.csv')) {
    throw new Error('Please upload a .csv file.')
  }

  const csvText = await file.text()
  return parseMcqCsvText(csvText, context)
}
