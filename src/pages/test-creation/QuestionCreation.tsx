import axios from 'axios'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import MainLayout from '../../components/layout/MainLayout'
import PublishButton from '../../components/layout/PublishButton'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import {
  initForTest,
  resetDrafts,
  setQuestionIds,
  upsertDraft,
} from '../../redux/slices/questionDraftSlice'
import {
  resetTestDraft,
  savePublishSettings,
} from '../../redux/slices/testCreationSlice'
import { questionService, toBulkQuestionApiItem } from '../../redux/services/questionService'
import { testService } from '../../redux/services/testService'
import {
  buildCreatedTestFromDraft,
  buildDraftExitTestPayload,
  buildEditExitTestPayload,
  buildMetaFromDraft,
  buildPutTestPayload,
  getOrderedQuestionIds,
  getStatusFromPublishMode,
  mapQuestionIdsByNumber,
} from '../../redux/types/testCreation.types'
import type { PublishSettingsDraft } from '../../redux/types/testCreation.types'
import type { McqQuestionDraft } from '../../redux/types/question.types'
import type { CreatedTest } from './test.types'
import deleteIcon from '../../assets/delete.png'
import TestCard from '../../components/dashboard/TestCard'
import RichTextEditor, { getPlainTextFromHtml } from '../../components/RichTextEditor'
import LiveUntilPanel from './LiveUntilPanel'
import { downloadMcqCsvTemplate, parseMcqCsvFile } from './mcqCsv.utils'
import { normalizeQuestionDifficulty } from './testEdit.utils'

type McqOption = {
  id: string
  text: string
}

type QuestionFormValues = {
  questionText: string
  options: McqOption[]
  correctOptionId: string
  solution: string
  questionDifficulty: string
  questionTopic: string
  questionSubTopic: string
}

function createEmptyQuestionFormValues(
  difficulty = 'easy',
  topic = '',
  subTopic = '',
): QuestionFormValues {
  return {
    questionText: '',
    options: createEmptyOptions(),
    correctOptionId: '',
    solution: '',
    questionDifficulty: difficulty,
    questionTopic: topic,
    questionSubTopic: subTopic,
  }
}

function createEmptyOptions(): McqOption[] {
  return Array.from({ length: 4 }, (_, index) => ({
    id: `option-${index + 1}`,
    text: '',
  }))
}

function correctOptionToId(correctOption: McqQuestionDraft['correct_option']) {
  return `option-${correctOption.replace('option', '')}`
}

function draftToFormValues(saved: McqQuestionDraft, test: CreatedTest): QuestionFormValues {
  return {
    questionText: saved.question,
    options: [
      { id: 'option-1', text: saved.option1 },
      { id: 'option-2', text: saved.option2 },
      { id: 'option-3', text: saved.option3 },
      { id: 'option-4', text: saved.option4 },
    ],
    correctOptionId: correctOptionToId(saved.correct_option),
    solution: saved.explanation,
    questionDifficulty: saved.difficulty,
    questionTopic: saved.topic_id ?? test.topics?.[0] ?? '',
    questionSubTopic: saved.sub_topic_id ?? test.sub_topics?.[0] ?? '',
  }
}

function QuestionStatusIcon({ isDone }: { isDone: boolean }) {
  if (isDone) {
    return (
      <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#22c55e]">
        <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path
            d="M2.5 6L5 8.5L9.5 3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    )
  }

  return (
    <span
      className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#e5e7eb]"
      aria-hidden
    >
      <span className="block h-0.5 w-2.5 rounded-full bg-white" />
    </span>
  )
}

function QuestionNavChevrons({ isDone }: { isDone: boolean }) {
  return (
    <span
      className={`shrink-0 text-[11px] font-bold leading-none tracking-[-0.2em] ${
        isDone ? 'text-[#22c55e]' : 'text-[#d1d5db]'
      }`}
      aria-hidden
    >
      &raquo;&raquo;
    </span>
  )
}

function buildDraftFromForm(
  testId: string,
  subjectId: string,
  topicId: string,
  subTopicId: string,
  questionText: string,
  options: McqOption[],
  correctOptionId: string,
  solution: string,
  questionDifficulty: string,
): { draft: McqQuestionDraft | null; error: string } {
  const trimmedQuestion = questionText.trim()
  const plainQuestion = getPlainTextFromHtml(trimmedQuestion)
  const firstFourOptions = options.slice(0, 4)

  if (!plainQuestion) {
    return { draft: null, error: 'Question text is required' }
  }

  if (firstFourOptions.length < 4 || firstFourOptions.some((option) => !option.text.trim())) {
    return { draft: null, error: 'Please provide all four options' }
  }

  if (!correctOptionId) {
    return { draft: null, error: 'Please select the correct option' }
  }

  const correctIndex = firstFourOptions.findIndex((option) => option.id === correctOptionId)
  if (correctIndex < 0) {
    return { draft: null, error: 'Correct option must be one of the first four options' }
  }

  return {
    draft: {
      type: 'mcq',
      question: trimmedQuestion,
      option1: firstFourOptions[0].text.trim(),
      option2: firstFourOptions[1].text.trim(),
      option3: firstFourOptions[2].text.trim(),
      option4: firstFourOptions[3].text.trim(),
      correct_option: `option${correctIndex + 1}` as McqQuestionDraft['correct_option'],
      explanation: solution.trim(),
      difficulty: questionDifficulty as McqQuestionDraft['difficulty'],
      test_id: testId,
      subject: subjectId,
      topic_id: topicId,
      sub_topic_id: subTopicId,
    },
    error: '',
  }
}

function QuestionCreation() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const testDraft = useAppSelector((s) => s.testCreation.draft)
  const isEditMode = useAppSelector((s) => s.testCreation.isEditMode)
  const publishSettings = useAppSelector((s) => s.testCreation.publishSettings)
  const drafts = useAppSelector((s) => s.questionDraft.drafts)
  const storedQuestionIds = useAppSelector((s) => s.questionDraft.questionIds)

  const test = useMemo(
    () => (testDraft ? buildCreatedTestFromDraft(testDraft) : null),
    [testDraft],
  )
  const meta = useMemo(() => (testDraft ? buildMetaFromDraft(testDraft) : null), [testDraft])

  const totalQuestions = test?.total_questions ?? 0

  const [currentQuestion, setCurrentQuestion] = useState(1)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')
  const [showPublishPanel, setShowPublishPanel] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [isFinishing, setIsFinishing] = useState(false)
  const [isQuestionPanelCollapsed, setIsQuestionPanelCollapsed] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [isBulkUploading, setIsBulkUploading] = useState(false)
  const csvInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    control,
    reset,
    getValues,
    setValue,
  } = useForm<QuestionFormValues>({
    defaultValues: createEmptyQuestionFormValues(
      test?.difficulty ?? 'easy',
      test?.topics?.[0] ?? '',
      test?.sub_topics?.[0] ?? '',
    ),
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'options',
    keyName: '_fieldId',
  })

  const createdQuestionNumbers = useMemo(
    () =>
      Object.keys(drafts)
        .map(Number)
        .filter((n) => n >= 1 && n <= totalQuestions)
        .sort((a, b) => a - b),
    [drafts, totalQuestions],
  )

  const savedQuestionNumbers = useMemo(
    () =>
      Object.keys(storedQuestionIds)
        .map(Number)
        .filter((n) => n >= 1 && n <= totalQuestions)
        .sort((a, b) => a - b),
    [storedQuestionIds, totalQuestions],
  )

  const allQuestionsSavedToApi = savedQuestionNumbers.length >= totalQuestions && totalQuestions > 0

  const canPublish =
    totalQuestions > 0 &&
    (isEditMode ? Boolean(testDraft?.id) : allQuestionsSavedToApi)

  const hasCreatedQuestions = createdQuestionNumbers.length > 0 || allQuestionsSavedToApi

  const displayTest = useMemo(() => {
    if (!test || !meta) return null

    return {
      ...test,
      subject: meta.subjectName || test.subject,
      topics: meta.topicNames.length > 0 ? meta.topicNames : test.topics,
      sub_topics: meta.subTopicNames.length > 0 ? meta.subTopicNames : test.sub_topics,
    }
  }, [test, meta])

  const topicOptions = useMemo(() => {
    const names = meta?.topicNames ?? []
    const ids = test?.topics ?? []
    return ids.map((id, index) => ({
      id,
      name: names[index] ?? `Topic ${index + 1}`,
    }))
  }, [meta?.topicNames, test?.topics])

  const subTopicOptions = useMemo(() => {
    const names = meta?.subTopicNames ?? []
    const ids = test?.sub_topics ?? []
    return ids.map((id, index) => ({
      id,
      name: names[index] ?? `Sub Topic ${index + 1}`,
    }))
  }, [meta?.subTopicNames, test?.sub_topics])

  useEffect(() => {
    if (test?.id) {
      dispatch(initForTest({ testId: test.id }))
    }
  }, [dispatch, test?.id])

  useEffect(() => {
    if (!test?.id) return

    const saved = drafts[currentQuestion]
    if (!saved) {
      reset(
        createEmptyQuestionFormValues(
          test.difficulty ?? 'easy',
          test.topics?.[0] ?? '',
          test.sub_topics?.[0] ?? '',
        ),
      )
      return
    }

    reset(draftToFormValues(saved, test))
  }, [currentQuestion, drafts, reset, test])

  if (!test || !meta) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-3xl rounded-md border border-[#dbe1ee] bg-white p-8 text-center">
          <p className="text-[#5e6779]">No test data found. Please create a test first.</p>
          <button
            type="button"
            onClick={() => navigate('/test-creation')}
            className="mt-4 h-10 rounded-md bg-[#5d7df1] px-6 text-sm font-semibold text-white"
          >
            Go to Test Creation
          </button>
        </div>
      </MainLayout>
    )
  }

  const goToQuestion = (questionNumber: number) => {
    if (questionNumber < 1 || questionNumber > totalQuestions) return
    setShowPublishPanel(false)
    setSubmitError('')
    setSubmitSuccess('')

    if (questionNumber === currentQuestion) {
      const saved = drafts[questionNumber]
      reset(
        saved
          ? draftToFormValues(saved, test)
          : createEmptyQuestionFormValues(
              test.difficulty ?? 'easy',
              test.topics?.[0] ?? '',
              test.sub_topics?.[0] ?? '',
            ),
      )
      return
    }

    setCurrentQuestion(questionNumber)
  }

  const handlePrevQuestion = () => {
    if (currentQuestion > 1) setCurrentQuestion((prev) => prev - 1)
  }

  const handleArrowNext = () => {
    if (currentQuestion < totalQuestions) setCurrentQuestion((prev) => prev + 1)
  }

  const removeOption = (id: string) => {
    const optionIndex = fields.findIndex((option) => option.id === id)
    if (optionIndex < 0) return

    remove(optionIndex)
    if (getValues('correctOptionId') === id) {
      setValue('correctOptionId', '')
    }
  }

  const addOption = () => {
    append({ id: `option-${Date.now()}`, text: '' })
  }

  const clearQuestionEditor = () => {
    reset({
      ...getValues(),
      questionText: '',
      options: createEmptyOptions(),
      correctOptionId: '',
      solution: '',
    })
  }

  const handleCsvDownload = () => {
    downloadMcqCsvTemplate()
  }

  const handleMcqUploadClick = () => {
    csvInputRef.current?.click()
  }

  const resetQuestionCreationSection = () => {
    setCurrentQuestion(1)
    setShowPublishPanel(false)
    setSubmitError('')
    setSubmitSuccess(
      isEditMode
        ? 'Questions updated successfully. Click Publish to save test settings.'
        : 'All questions saved. Click Publish to set live settings and create the test.',
    )
  }

  const saveCurrentQuestionToRedux = () => {
    const values = getValues()
    const { draft, error } = buildDraftFromForm(
      test.id,
      test.subject,
      values.questionTopic,
      values.questionSubTopic,
      values.questionText,
      values.options,
      values.correctOptionId,
      values.solution,
      values.questionDifficulty,
    )

    if (!draft) {
      setSubmitError(error)
      return null
    }

    dispatch(upsertDraft({ questionNumber: currentQuestion, draft }))
    setSubmitError('')
    return draft
  }

  const buildMergedDrafts = (savedDraft: McqQuestionDraft | null) => {
    const values = getValues()
    const { draft: currentDraft, error: currentDraftError } = buildDraftFromForm(
      test.id,
      test.subject,
      values.questionTopic,
      values.questionSubTopic,
      values.questionText,
      values.options,
      values.correctOptionId,
      values.solution,
      values.questionDifficulty,
    )

    const mergedDrafts = { ...drafts }

    if (savedDraft) {
      mergedDrafts[currentQuestion] = savedDraft
    } else if (currentDraft) {
      mergedDrafts[currentQuestion] = currentDraft
      dispatch(upsertDraft({ questionNumber: currentQuestion, draft: currentDraft }))
    } else if (
      getPlainTextFromHtml(values.questionText) ||
      values.options.some((option) => option.text.trim())
    ) {
      return { mergedDrafts: null, error: currentDraftError }
    }

    return { mergedDrafts, error: '' }
  }

  const formatApiError = (error: unknown, fallback: string) => {
    if (axios.isAxiosError(error)) {
      const responseData = error.response?.data as
        | {
            message?: string
            errors?: { msg?: string }[] | { message?: string }
          }
        | undefined
      const validationMessages = Array.isArray(responseData?.errors)
        ? responseData.errors
            .map((entry) => entry.msg)
            .filter(Boolean)
            .join('. ')
        : responseData?.errors?.message
      return validationMessages || responseData?.message || fallback
    }
    if (error instanceof Error) return error.message
    return fallback
  }

  const submitBulkQuestions = async (mergedDrafts: Record<number, McqQuestionDraft>) => {
    if (!testDraft) return null

    const requiredCount = Number(testDraft.totalQuestions)
    const savedCount = Object.keys(mergedDrafts).filter((key) => mergedDrafts[Number(key)]).length

    if (savedCount < requiredCount) {
      setSubmitError(`Please complete all ${requiredCount} questions before continuing.`)
      return null
    }

    const existingQuestionIds = getOrderedQuestionIds(mergedDrafts, storedQuestionIds)
    if (isEditMode && existingQuestionIds.length === requiredCount) {
      return questionService.putFromDrafts(mergedDrafts, storedQuestionIds)
    }

    if (!isEditMode && existingQuestionIds.length === requiredCount) {
      return existingQuestionIds
    }

    const questionIds = await questionService.createBulkFromDrafts(mergedDrafts, requiredCount)
    dispatch(setQuestionIds(mapQuestionIdsByNumber(mergedDrafts, questionIds)))
    return questionIds
  }

  const handleCsvUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    setSubmitError('')
    setSubmitSuccess('')
    setIsBulkUploading(true)

    try {
      const result = await parseMcqCsvFile(file, {
        testId: test.id,
        subjectId: test.subject,
        defaultTopicId: test.topics?.[0] ?? '',
        defaultSubTopicId: test.sub_topics?.[0] ?? '',
        defaultDifficulty: normalizeQuestionDifficulty(test.difficulty),
        topicOptions,
        subTopicOptions,
        maxQuestions: totalQuestions,
      })

      const mergedDrafts = { ...drafts, ...result.drafts }

      Object.entries(result.drafts).forEach(([questionNumber, draft]) => {
        dispatch(upsertDraft({ questionNumber: Number(questionNumber), draft }))
      })

      if (result.importedCount === totalQuestions) {
        const questionIds = await submitBulkQuestions(mergedDrafts)
        if (!questionIds) return

        setCurrentQuestion(1)
        resetQuestionCreationSection()
        return
      }

      setCurrentQuestion(1)
      setSubmitSuccess(
        result.warning ??
          `Imported ${result.importedCount} question${result.importedCount === 1 ? '' : 's'} from CSV. Complete all ${totalQuestions} questions to save via bulk upload.`,
      )
    } catch (error) {
      setSubmitError(
        formatApiError(error, 'Unable to upload questions from CSV. Please try again.'),
      )
    } finally {
      setIsBulkUploading(false)
    }
  }

  const persistEditedQuestion = async (draft: McqQuestionDraft) => {
    const questionId = storedQuestionIds[currentQuestion]
    if (!questionId) return
    await questionService.putQuestion(questionId, toBulkQuestionApiItem(draft))
  }

  const onNext = async () => {
    setSubmitSuccess('')

    const savedDraft = saveCurrentQuestionToRedux()
    if (!savedDraft) return

    if (isEditMode) {
      setIsFinishing(true)
      setSubmitError('')

      try {
        if (currentQuestion < totalQuestions) {
          await persistEditedQuestion(savedDraft)
          setCurrentQuestion((prev) => prev + 1)
          return
        }

        const { mergedDrafts, error: mergeError } = buildMergedDrafts(savedDraft)
        if (!mergedDrafts) {
          setSubmitError(mergeError)
          return
        }

        await questionService.putFromDrafts(mergedDrafts, storedQuestionIds)
        resetQuestionCreationSection()
      } catch (error) {
        setSubmitError(formatApiError(error, 'Unable to update questions. Please try again.'))
      } finally {
        setIsFinishing(false)
      }
      return
    }

    if (currentQuestion < totalQuestions) {
      setCurrentQuestion((prev) => prev + 1)
      return
    }

    const { mergedDrafts, error: mergeError } = buildMergedDrafts(savedDraft)
    if (!mergedDrafts) {
      setSubmitError(mergeError)
      return
    }

    setIsFinishing(true)
    setSubmitError('')

    try {
      await submitBulkQuestions(mergedDrafts)
      resetQuestionCreationSection()
    } catch (error) {
      setSubmitError(formatApiError(error, 'Unable to save questions. Please try again.'))
    } finally {
      setIsFinishing(false)
    }
  }

  const handlePublish = () => {
    if (!canPublish) {
      if (!isEditMode) {
        setSubmitError('Please save all questions using Next before publishing.')
      }
      setSubmitSuccess('')
      return
    }

    setSubmitError('')
    setSubmitSuccess('')
    setShowPublishPanel(true)
  }

  const handlePublishSettingsCancel = () => {
    setShowPublishPanel(false)
    setSubmitError('')
    setSubmitSuccess('')
  }

  const handlePublishSettingsConfirm = async (settings: PublishSettingsDraft) => {
    if (!testDraft || !test) return

    if (settings.publishMode === 'schedule_publish' && (!settings.scheduledPublishDate || !settings.scheduledPublishTime)) {
      setSubmitError('Please select schedule publish date and time')
      return
    }

    if (!isEditMode) {
      const requiredCount = Number(testDraft.totalQuestions)
      const savedCount = Object.keys(storedQuestionIds).filter(
        (key) => storedQuestionIds[Number(key)],
      ).length

      if (savedCount !== requiredCount) {
        setSubmitError('Please save all questions using Next before publishing.')
        return
      }
    }

    if (!testDraft.id) {
      setSubmitError('Test ID not found. Please go back and create the test again.')
      return
    }

    setIsPublishing(true)
    setSubmitError('')
    setSubmitSuccess('')

    try {
      const savedDraft = saveCurrentQuestionToRedux()
      const { mergedDrafts, error: mergeError } = buildMergedDrafts(savedDraft)

      if (isEditMode) {
        if (!mergedDrafts) {
          setSubmitError(mergeError)
          return
        }
        await questionService.putFromDrafts(mergedDrafts, storedQuestionIds)
      }

      const draftsForIds = mergedDrafts ?? drafts
      const questionIds = getOrderedQuestionIds(draftsForIds, storedQuestionIds)
      const payload = buildPutTestPayload(
        testDraft,
        questionIds,
        getStatusFromPublishMode(settings.publishMode),
      )
      const response = await testService.putTest(testDraft.id, payload)
      dispatch(savePublishSettings(settings))

      dispatch(resetDrafts())
      dispatch(resetTestDraft())
      setSubmitSuccess(response.message || 'Test published successfully')
      setShowPublishPanel(false)
      navigate('/dashboard')
    } catch (error) {
      setSubmitError(formatApiError(error, 'Unable to publish test. Please try again.'))
    } finally {
      setIsPublishing(false)
    }
  }

  const saveTestAsDraftAndExit = async () => {
    if (!testDraft) return

    setIsExiting(true)
    setSubmitError('')

    try {
      if (isEditMode) {
        if (!testDraft.id) {
          setSubmitError('Test ID not found. Please go back and open the test again.')
          return
        }

        const savedDraft = saveCurrentQuestionToRedux()
        const { mergedDrafts } = buildMergedDrafts(savedDraft)
        const draftsToSync = mergedDrafts ?? drafts

        if (
          Object.keys(storedQuestionIds).length > 0 &&
          Object.keys(draftsToSync).length > 0
        ) {
          await questionService.putFromDrafts(draftsToSync, storedQuestionIds)
        }

        const questionIds = getOrderedQuestionIds(draftsToSync, storedQuestionIds)
        const payload = buildEditExitTestPayload(testDraft, questionIds)

        await testService.putTest(testDraft.id, payload)
        dispatch(resetDrafts())
        dispatch(resetTestDraft())
        setShowExitConfirm(false)
        navigate('/dashboard')
        return
      }

      const payload = buildDraftExitTestPayload(testDraft)
      await testService.createTest(payload)
      dispatch(resetDrafts())
      dispatch(resetTestDraft())
      setShowExitConfirm(false)
      navigate('/test-creation')
    } catch (error) {
      setSubmitError(
        formatApiError(
          error,
          isEditMode
            ? 'Unable to save test changes. Please try again.'
            : 'Unable to save test as draft. Please try again.',
        ),
      )
      setShowExitConfirm(false)
    } finally {
      setIsExiting(false)
    }
  }

  const handleExitClick = () => {
    if (hasCreatedQuestions) {
      setShowExitConfirm(true)
      return
    }

    void saveTestAsDraftAndExit()
  }

  const handleExitConfirmYes = () => {
    void saveTestAsDraftAndExit()
  }

  const publishButton = (
    <PublishButton
      onClick={handlePublish}
      disabled={isFinishing || isPublishing || !canPublish}
      label="Publish"
    />
  )

  const breadcrumb = isEditMode
    ? `Test Creation / Edit Test / ${testDraft?.selectedType ?? 'Chapter Wise'}`
    : `Test Creation / Create Test / ${testDraft?.selectedType ?? 'Chapter Wise'}`

  return (
    <MainLayout
      breadcrumb={breadcrumb}
      headerAction={showPublishPanel ? undefined : publishButton}
    >
      <div className="flex min-h-[calc(100vh-8rem)] gap-4">
        <aside
          className={`shrink-0 bg-white transition-all ${
            isQuestionPanelCollapsed ? 'w-11 px-1.5 py-4' : 'w-[248px] px-1 py-4'
          }`}
        >
          <div
            className={`mb-5 flex items-center gap-2 ${
              isQuestionPanelCollapsed ? 'justify-center' : 'justify-between px-2'
            }`}
          >
            {!isQuestionPanelCollapsed && (
              <h2 className="text-[15px] font-normal text-[#6b7280]">Question creation</h2>
            )}
            <button
              type="button"
              onClick={() => setIsQuestionPanelCollapsed((prev) => !prev)}
              className="text-[13px] font-bold leading-none tracking-[-0.15em] text-[#8b9cf7] hover:text-[#6d84f0]"
              aria-label={isQuestionPanelCollapsed ? 'Expand question list' : 'Collapse question list'}
            >
              {isQuestionPanelCollapsed ? '»»' : '««'}
            </button>
          </div>

          {!isQuestionPanelCollapsed && (
            <>
              <p className="mb-4 px-2 text-sm text-[#9ca3af]">
                Total Questions .{' '}
                <span className="font-semibold text-[#4b5563]">{totalQuestions}</span>
              </p>
              <ul className="max-h-[calc(100vh-14rem)] space-y-2.5 overflow-y-auto px-1">
                {Array.from({ length: totalQuestions }, (_, index) => {
                  const questionNumber = index + 1
                  const isActive = questionNumber === currentQuestion
                  const isDone =
                    savedQuestionNumbers.includes(questionNumber) ||
                    createdQuestionNumbers.includes(questionNumber)

                  let cardClass =
                    'flex w-full items-center gap-3 rounded-[10px] border px-3 py-3 text-left text-[15px] transition'

                  if (isDone) {
                    cardClass += isActive
                      ? ' border-[#22c55e] bg-[#dcfce7] text-[#15803d]'
                      : ' border-[#22c55e] bg-[#f0fdf4] text-[#15803d] hover:bg-[#ecfdf5]'
                  } else {
                    cardClass += ' border-[#e5e7eb] bg-white text-[#d1d5db] hover:border-[#d1d5db]'
                  }

                  return (
                    <li key={questionNumber}>
                      <button
                        type="button"
                        onClick={() => goToQuestion(questionNumber)}
                        className={cardClass}
                        aria-current={isActive ? 'step' : undefined}
                        aria-label={
                          isDone
                            ? `Question ${questionNumber}, completed`
                            : `Question ${questionNumber}, not completed`
                        }
                      >
                        <QuestionStatusIcon isDone={isDone} />
                        <span className={`flex-1 ${isDone ? 'font-medium' : 'font-normal'}`}>
                          Question {questionNumber}
                        </span>
                        <QuestionNavChevrons isDone={isDone} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          {displayTest && (
            <TestCard
              test={displayTest}
              onEdit={() =>
                navigate(
                  isEditMode && test?.id
                    ? `/test-creation/edit/${test.id}`
                    : '/test-creation',
                )
              }
            />
          )}

          {(submitError || submitSuccess) && (
            <div className="space-y-2">
              {submitError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {submitError}
                </p>
              )}
              {submitSuccess && (
                <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                  {submitSuccess}
                </p>
              )}
            </div>
          )}

          {showPublishPanel ? (
            <LiveUntilPanel
              initialValues={publishSettings}
              isSubmitting={isPublishing}
              onCancel={handlePublishSettingsCancel}
              onConfirm={handlePublishSettingsConfirm}
            />
          ) : (
            <form onSubmit={handleSubmit(onNext)} noValidate className="space-y-4">
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => void handleCsvUpload(event)}
          />
          <section className="rounded-md border border-[#dbe1ee] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-[#2f3643]">
                Question {currentQuestion}/{totalQuestions}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMcqUploadClick}
                  disabled={isBulkUploading}
                  className="rounded-md border border-[#d9dfec] px-3 py-1.5 text-sm text-[#434d5f] hover:bg-[#f8f9fc] disabled:opacity-70"
                >
                  {isBulkUploading ? 'Uploading...' : '+ MCQ'}
                </button>
                <button
                  type="button"
                  onClick={handleCsvDownload}
                  className="rounded-md border border-[#d9dfec] px-3 py-1.5 text-sm text-[#434d5f] hover:bg-[#f8f9fc]"
                >
                  CSV
                </button>
              </div>
            </div>

            <button
              type="button"
              className="mb-3 flex items-center gap-1.5 text-sm text-red-500"
              onClick={clearQuestionEditor}
            >
              <img src={deleteIcon} alt="" aria-hidden className="h-4 w-4" />
              Delete All Edits
            </button>

            <Controller
              name="questionText"
              control={control}
              render={({ field }) => (
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Type here"
                  minHeight={160}
                />
              )}
            />
          </section>

          <section className="rounded-md border border-[#dbe1ee] bg-white p-5">
            <p className="mb-3 text-sm font-semibold text-[#434d5f]">Type the options below</p>
            <div className="space-y-3">
              {fields.map((option, index) => (
                <div key={option._fieldId} className="flex items-center gap-3">
                  <input
                    type="hidden"
                    {...register(`options.${index}.id` as const)}
                  />
                  <input
                    type="radio"
                    value={option.id}
                    {...register('correctOptionId')}
                    className="h-4 w-4 text-[#5576e8]"
                  />
                  <input
                    type="text"
                    placeholder="Type Option here"
                    {...register(`options.${index}.text` as const)}
                    className="h-11 flex-1 rounded-md border border-[#d9dfec] px-3 text-sm outline-none focus:border-[#7f9eff] focus:ring-2 focus:ring-[#7f9eff]/20"
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
                    className="transition-opacity hover:opacity-80"
                    aria-label="Remove option"
                  >
                    <img src={deleteIcon} alt="" aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addOption}
              className="mt-3 text-sm text-[#5d7df1] hover:underline"
            >
              + Add option
            </button>
          </section>

          <section className="rounded-md border border-[#dbe1ee] bg-white p-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-[#434d5f]">Add Solution</p>
              <button
                type="button"
                onClick={() => setValue('solution', '')}
                className="transition-opacity hover:opacity-80"
                aria-label="Clear solution"
              >
                <img src={deleteIcon} alt="" aria-hidden className="h-4 w-4" />
              </button>
            </div>
            <textarea
              placeholder="Type here"
              rows={4}
              {...register('solution')}
              className="w-full rounded-md border border-[#d9dfec] px-3 py-3 text-sm outline-none focus:border-[#7f9eff] focus:ring-2 focus:ring-[#7f9eff]/20"
            />
          </section>

          <div className="flex justify-center gap-6 py-2 text-[#8a95aa]">
            <button
              type="button"
              onClick={handlePrevQuestion}
              disabled={currentQuestion === 1}
              className="disabled:opacity-40"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleArrowNext}
              disabled={currentQuestion === totalQuestions}
              className="disabled:opacity-40"
            >
              ›
            </button>
          </div>

          <section className="rounded-md border border-[#dbe1ee] bg-white p-5">
            <h3 className="mb-4 text-base font-semibold text-[#2f3643]">Question settings</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#434d5f]">
                  Level of Difficulty
                </span>
                <select
                  {...register('questionDifficulty')}
                  className="h-11 w-full rounded-md border border-[#d9dfec] bg-white px-3 text-sm outline-none focus:border-[#7f9eff] focus:ring-2 focus:ring-[#7f9eff]/20"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="difficult">Difficult</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#434d5f]">Topic</span>
                <select
                  {...register('questionTopic')}
                  className="h-11 w-full rounded-md border border-[#d9dfec] bg-white px-3 text-sm outline-none focus:border-[#7f9eff] focus:ring-2 focus:ring-[#7f9eff]/20"
                >
                  {topicOptions.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#434d5f]">Sub-topic</span>
                <select
                  {...register('questionSubTopic')}
                  className="h-11 w-full rounded-md border border-[#d9dfec] bg-white px-3 text-sm outline-none focus:border-[#7f9eff] focus:ring-2 focus:ring-[#7f9eff]/20"
                >
                  {subTopicOptions.map((subTopic) => (
                    <option key={subTopic.id} value={subTopic.id}>
                      {subTopic.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <button
              type="button"
              onClick={handleExitClick}
              disabled={isExiting || isFinishing || isPublishing}
              className="h-10 rounded-md bg-[#f4a9a0] px-6 text-sm font-medium text-[#7f1d1d] hover:bg-[#ef9a90] disabled:opacity-70"
            >
              Exit Test Creation
            </button>
            <button
              type="submit"
              disabled={isExiting || isFinishing || isPublishing}
              className="h-10 rounded-md bg-[#5d7df1] px-8 text-sm font-semibold text-white hover:bg-[#4f70e8] disabled:opacity-70"
            >
              {isFinishing
                ? isEditMode
                  ? 'Saving...'
                  : 'Saving questions...'
                : isEditMode
                  ? 'Save'
                  : 'Next'}
            </button>
          </div>
            </form>
          )}
        </div>
      </div>
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
        >
          <div className="w-full max-w-md rounded-lg border border-[#dbe1ee] bg-white p-6 shadow-lg">
            <h2 id="exit-confirm-title" className="text-lg font-semibold text-[#2f3643]">
              Exit test creation?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5e6779]">
              Are you sure you want to exit? If you exit, the questions you have created will be
              lost.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                disabled={isExiting}
                className="h-10 rounded-md border border-[#d9dfec] bg-white px-5 text-sm font-medium text-[#434d5f] hover:bg-[#f8f9fc] disabled:opacity-70"
              >
                No
              </button>
              <button
                type="button"
                onClick={handleExitConfirmYes}
                disabled={isExiting}
                className="h-10 rounded-md bg-[#5d7df1] px-5 text-sm font-semibold text-white hover:bg-[#4f70e8] disabled:opacity-70"
              >
                {isExiting ? 'Saving...' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  )
}

export default QuestionCreation
