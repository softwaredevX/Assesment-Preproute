import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import FormInput from "../../components/form/FormInput";
import FormSelect from "../../components/form/FormSelect";
import { formLabelClass } from "../../components/form/formFieldStyles";
import MainLayout from "../../components/layout/MainLayout";
import api from "../../api/axios";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { testService } from "../../redux/services/testService";
import {
  resetTestDraft,
  saveTestDraft,
  setEditMode,
} from "../../redux/slices/testCreationSlice";
import {
  initForTest,
  loadTestQuestions,
  resetDrafts,
} from "../../redux/slices/questionDraftSlice";
import { questionService } from "../../redux/services/questionService";
import {
  buildTestFormDraftFromApi,
  extractQuestionIds,
  mapApiQuestionToDraft,
} from "./testEdit.utils";
import { fetchTestsThunk } from "../../redux/thunks/testsThunks";
import {
  buildDraftExitTestPayload,
  type TestFormDraft,
} from "../../redux/types/testCreation.types";
import type { McqQuestionDraft } from "../../redux/types/question.types";

const TEST_NAME_DEBOUNCE_MS = 400;
const testTypes = ["Chapter Wise", "PYQ", "Mock Test"] as const;
const difficultyLevels = ["Easy", "Medium", "Difficult"] as const;

type Subject = {
  id: string;
  name: string;
};

type SubjectsResponse = {
  data: Subject[];
};

type Topic = {
  id: string;
  subject_id: string;
  name: string;
};

type TopicsResponse = {
  data: Topic[];
};

type SubTopic = {
  id: string;
  name: string;
  topic_id: string;
};

type SubTopicsResponse = {
  success: boolean;
  data: SubTopic[];
};

type TestCreationFormValues = {
  selectedType: (typeof testTypes)[number];
  difficulty: (typeof difficultyLevels)[number];
  selectedSubject: string;
  selectedTopic: string;
  selectedSubTopic: string;
  testName: string;
  duration: string;
  wrongMarks: string;
  unattemptMarks: string;
  correctMarks: string;
  totalQuestions: string;
  totalMarks: string;
};

const defaultFormValues: TestCreationFormValues = {
  selectedType: "Chapter Wise",
  difficulty: "Easy",
  selectedSubject: "",
  selectedTopic: "",
  selectedSubTopic: "",
  testName: "",
  duration: "",
  wrongMarks: "-1",
  unattemptMarks: "0",
  correctMarks: "5",
  totalQuestions: "",
  totalMarks: "",
};

const requiredFieldsMessage =
  "Please provide duration, total questions and total marks";

function formatApiError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as
      | {
          message?: string;
          errors?: { msg?: string }[] | { message?: string };
        }
      | undefined;
    const validationMessages = Array.isArray(responseData?.errors)
      ? responseData.errors
          .map((entry) => entry.msg)
          .filter(Boolean)
          .join(". ")
      : responseData?.errors?.message;
    return validationMessages || responseData?.message || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

function TestCreation() {
  const navigate = useNavigate();
  const { testId: editTestId } = useParams<{ testId?: string }>();
  const isEditMode = Boolean(editTestId);
  const dispatch = useAppDispatch();
  const savedDraft = useAppSelector((s) => s.testCreation.draft);
  const questionDraftState = useAppSelector((s) => s.questionDraft);
  const existingTests = useAppSelector((s) => s.tests.tests);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isSubjectsLoading, setIsSubjectsLoading] = useState(true);
  const [subjectError, setSubjectError] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isTopicsLoading, setIsTopicsLoading] = useState(false);
  const [topicError, setTopicError] = useState("");
  const [subTopics, setSubTopics] = useState<SubTopic[]>([]);
  const [isSubTopicsLoading, setIsSubTopicsLoading] = useState(false);
  const [subTopicError, setSubTopicError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingTest, setIsLoadingTest] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<TestCreationFormValues>({
    defaultValues: defaultFormValues,
  });

  const selectedType = watch("selectedType");
  const selectedSubject = watch("selectedSubject");
  const selectedTopic = watch("selectedTopic");
  const selectedSubTopic = watch("selectedSubTopic");
  const testName = watch("testName");
  const testNameError = errors.testName?.message ?? "";
  const createError = errors.root?.message ?? "";

  const prevSubjectRef = useRef("");
  const prevTopicRef = useRef("");
  const loadedEditTestIdRef = useRef<string | null>(null);
  const testNameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const validateTestName = useCallback(
    (value: string) => {
      const trimmed = value.trim();

      if (!trimmed) {
        clearErrors("testName");
        return;
      }

      if (isEditMode) {
        clearErrors("testName");
        return;
      }

      const normalized = trimmed.toLowerCase();
      const currentTestId = editTestId ?? savedDraft?.id;
      const isDuplicate = existingTests.some(
        (test) =>
          test.name.trim().toLowerCase() === normalized &&
          test.id !== currentTestId,
      );

      if (isDuplicate) {
        setError("testName", { message: "Test name already exist" });
      } else {
        clearErrors("testName");
      }
    },
    [clearErrors, editTestId, existingTests, isEditMode, savedDraft?.id, setError],
  );

  const handleTestNameChange = (value: string) => {
    if (testNameDebounceRef.current) {
      clearTimeout(testNameDebounceRef.current);
    }

    testNameDebounceRef.current = setTimeout(() => {
      validateTestName(value);
    }, TEST_NAME_DEBOUNCE_MS);
  };

  useEffect(() => {
    void dispatch(fetchTestsThunk());
  }, [dispatch]);

  useEffect(() => {
    if (!editTestId) {
      dispatch(setEditMode(false));
    }
  }, [dispatch, editTestId]);

  useEffect(() => {
    return () => {
      if (testNameDebounceRef.current) {
        clearTimeout(testNameDebounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!testName.trim()) return;
    validateTestName(testName);
  }, [existingTests, savedDraft?.id, testName, validateTestName]);

  useEffect(() => {
    if (!editTestId) {
      loadedEditTestIdRef.current = null;
      return;
    }

    if (loadedEditTestIdRef.current === editTestId) return;

    let cancelled = false;

    const loadTestForEdit = async () => {
      setIsLoadingTest(true);
      setLoadError("");

      try {
        dispatch(resetTestDraft());
        dispatch(resetDrafts());

        const [testResponse, subjectsResponse] = await Promise.all([
          testService.fetchTestById(editTestId),
          api.get<SubjectsResponse>("/subjects"),
        ]);

        if (cancelled) return;

        const { draft, topics: resolvedTopics, subTopics: resolvedSubTopics } =
          await buildTestFormDraftFromApi(
            testResponse.data,
            subjectsResponse.data.data,
            api,
          );

        if (cancelled) return;

        setSubjects(subjectsResponse.data.data);
        setIsSubjectsLoading(false);
        setTopics(resolvedTopics);
        setSubTopics(resolvedSubTopics);
        setIsTopicsLoading(false);
        setIsSubTopicsLoading(false);
        prevSubjectRef.current = draft.selectedSubject;
        prevTopicRef.current = draft.selectedTopic;

        const questionIdList = extractQuestionIds(testResponse.data.questions);
        const drafts: Record<number, McqQuestionDraft> = {};
        const questionIds: Record<number, string> = {};

        if (questionIdList.length > 0) {
          const questionResponses = await Promise.all(
            questionIdList.map((questionId) =>
              questionService.fetchQuestionById(questionId),
            ),
          );

          if (cancelled) return;

          questionResponses.forEach((response, index) => {
            const questionNumber = index + 1;
            const question = response.data;

            drafts[questionNumber] = mapApiQuestionToDraft(
              question,
              testResponse.data.id,
              draft.selectedSubject,
              draft.selectedTopic,
              draft.selectedSubTopic,
            );
            questionIds[questionNumber] = question.id;
          });
        }

        loadedEditTestIdRef.current = editTestId;

        dispatch(saveTestDraft(draft));
        dispatch(setEditMode(true));
        dispatch(
          loadTestQuestions({
            testId: testResponse.data.id,
            drafts,
            questionIds,
          }),
        );

        reset({
          selectedType: draft.selectedType,
          difficulty: draft.difficulty,
          selectedSubject: draft.selectedSubject,
          selectedTopic: draft.selectedTopic,
          selectedSubTopic: draft.selectedSubTopic,
          testName: draft.testName,
          duration: draft.duration,
          wrongMarks: draft.wrongMarks,
          unattemptMarks: draft.unattemptMarks,
          correctMarks: draft.correctMarks,
          totalQuestions: draft.totalQuestions,
          totalMarks: draft.totalMarks,
        });
        validateTestName(draft.testName);
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            formatApiError(error, "Unable to load test for editing. Please try again."),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingTest(false);
        }
      }
    };

    void loadTestForEdit();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per editTestId; reset/validateTestName must not retrigger fetch
  }, [dispatch, editTestId]);

  useEffect(() => {
    if (isEditMode) return;
    if (!savedDraft) return;

    reset({
      selectedType: savedDraft.selectedType,
      difficulty: savedDraft.difficulty,
      selectedSubject: savedDraft.selectedSubject,
      selectedTopic: savedDraft.selectedTopic,
      selectedSubTopic: savedDraft.selectedSubTopic,
      testName: savedDraft.testName,
      duration: savedDraft.duration,
      wrongMarks: savedDraft.wrongMarks,
      unattemptMarks: savedDraft.unattemptMarks,
      correctMarks: savedDraft.correctMarks,
      totalQuestions: savedDraft.totalQuestions,
      totalMarks: savedDraft.totalMarks,
    });
    validateTestName(savedDraft.testName);
  }, [isEditMode, reset, savedDraft, validateTestName]);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await api.get<SubjectsResponse>("/subjects");
        setSubjects(response.data.data);
        setSubjectError("");
      } catch {
        setSubjectError("Unable to load subjects");
      } finally {
        setIsSubjectsLoading(false);
      }
    };

    fetchSubjects();
  }, []);

  useEffect(() => {
    const fetchTopicsBySubject = async () => {
      if (!selectedSubject) {
        setTopics([]);
        setValue("selectedTopic", "");
        setSubTopics([]);
        setValue("selectedSubTopic", "");
        setSubTopicError("");
        setTopicError("");
        return;
      }

      const subjectChanged =
        Boolean(prevSubjectRef.current) &&
        prevSubjectRef.current !== selectedSubject;
      prevSubjectRef.current = selectedSubject;

      if (subjectChanged) {
        setValue("selectedTopic", "");
        setSubTopics([]);
        setValue("selectedSubTopic", "");
      }

      setIsTopicsLoading(true);
      setTopicError("");

      try {
        const response = await api.get<TopicsResponse>(
          `/topics/subject/${selectedSubject}`,
        );
        setTopics(response.data.data);
        if (
          selectedTopic &&
          !response.data.data.some((topic) => topic.id === selectedTopic)
        ) {
          setValue("selectedTopic", "");
        }
      } catch {
        setTopics([]);
        setTopicError("Unable to load topics");
      } finally {
        setIsTopicsLoading(false);
      }
    };

    fetchTopicsBySubject();
  }, [selectedSubject, selectedTopic, setValue]);

  useEffect(() => {
    const fetchSubTopicsByTopic = async () => {
      if (!selectedTopic) {
        setSubTopics([]);
        setValue("selectedSubTopic", "");
        setSubTopicError("");
        return;
      }

      const topicChanged =
        Boolean(prevTopicRef.current) && prevTopicRef.current !== selectedTopic;
      prevTopicRef.current = selectedTopic;

      if (topicChanged) {
        setValue("selectedSubTopic", "");
      }

      setIsSubTopicsLoading(true);
      setSubTopicError("");

      try {
        const response = await api.get<SubTopicsResponse>(
          `/sub-topics/topic/${selectedTopic}`,
        );
        setSubTopics(response.data.data);
        if (
          selectedSubTopic &&
          !response.data.data.some(
            (subTopic) => subTopic.id === selectedSubTopic,
          )
        ) {
          setValue("selectedSubTopic", "");
        }
      } catch {
        setSubTopics([]);
        setSubTopicError("Unable to load sub topics");
      } finally {
        setIsSubTopicsLoading(false);
      }
    };

    fetchSubTopicsByTopic();
  }, [selectedSubTopic, selectedTopic, setValue]);

  const onSubmit = async (data: TestCreationFormValues) => {
    clearErrors("root");

    if (!data.testName.trim()) {
      setError("root", { message: "Test name is required" });
      return;
    }

    if (testNameError) {
      setError("root", { message: testNameError });
      return;
    }

    if (!data.selectedSubject || !data.selectedTopic) {
      setError("root", { message: "Please select subject and topic" });
      return;
    }

    if (!data.duration || !data.totalQuestions || !data.totalMarks) {
      setError("root", { message: requiredFieldsMessage });
      return;
    }

    const subjectName =
      subjects.find((s) => s.id === data.selectedSubject)?.name ?? "";
    const topicName = topics.find((t) => t.id === data.selectedTopic)?.name ?? "";
    const subTopicName =
      subTopics.find((st) => st.id === data.selectedSubTopic)?.name ?? "";

    const draftPayload: TestFormDraft = {
      id: savedDraft?.id ?? "",
      selectedType: data.selectedType,
      difficulty: data.difficulty,
      selectedSubject: data.selectedSubject,
      selectedTopic: data.selectedTopic,
      selectedSubTopic: data.selectedSubTopic,
      testName: data.testName.trim(),
      duration: data.duration,
      wrongMarks: data.wrongMarks,
      unattemptMarks: data.unattemptMarks,
      correctMarks: data.correctMarks,
      totalQuestions: data.totalQuestions,
      totalMarks: data.totalMarks,
      subjectName,
      topicName,
      subTopicName,
    };

    let testId = savedDraft?.id || editTestId;

    if (!testId) {
      setIsSubmitting(true);

      try {
        const response = await testService.createTest(
          buildDraftExitTestPayload(draftPayload),
        );
        testId = response.data?.id ?? crypto.randomUUID();
      } catch (error) {
        setError("root", {
          message: formatApiError(
            error,
            "Unable to create test draft. Please try again.",
          ),
        });
        return;
      } finally {
        setIsSubmitting(false);
      }
    }

    dispatch(saveTestDraft({ ...draftPayload, id: testId }));

    const hasPreloadedQuestions =
      questionDraftState.testId === testId &&
      Object.keys(questionDraftState.questionIds).length > 0;

    if (!hasPreloadedQuestions) {
      dispatch(resetDrafts());
      dispatch(initForTest({ testId }));
    }

    navigate("/test-creation/questions");
  };

  const handleReset = () => {
    dispatch(resetTestDraft());
    dispatch(resetDrafts());
    reset(defaultFormValues);
    clearErrors();

    if (isEditMode) {
      navigate("/dashboard");
    }
  };

  const breadcrumb = isEditMode
    ? `Test Creation / Edit Test / ${selectedType}`
    : `Test Creation / Create Test / ${selectedType}`;

  if (isLoadingTest) {
    return (
      <MainLayout breadcrumb={breadcrumb}>
        <div className="rounded-lg border border-[#dbe1ee] bg-white p-8 text-center">
          <p className="text-[#5e6779]">Loading test details…</p>
        </div>
      </MainLayout>
    );
  }

  if (loadError) {
    return (
      <MainLayout breadcrumb={breadcrumb}>
        <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-8 text-center">
          <p className="text-sm text-[#b91c1c]">{loadError}</p>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="mt-4 h-10 rounded-md bg-[#6d7ee8] px-6 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout breadcrumb={breadcrumb}>
      <section className="w-full min-w-0 rounded-lg border border-[#dbe1ee] bg-white">
        <div className="border-b border-[#e8ecf4] px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="inline-flex overflow-hidden rounded-md border border-[#dbe1ee] bg-[#f4f7fd]">
            {testTypes.map((type) => {
              const isSelected = selectedType === type;

              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setValue("selectedType", type)}
                  className={`border-r border-[#dbe1ee] px-5 py-2.5 text-sm transition last:border-r-0 ${
                    isSelected
                      ? "bg-white font-medium text-[#3f5bcc] ring-1 ring-inset ring-[#b8c9f5]"
                      : "bg-transparent text-[#8a95aa] hover:text-[#5d6f9f]"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        <form
          className="px-4 py-6 sm:px-6"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {createError && (
            <p className="mb-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {createError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-x-12 gap-y-5 lg:grid-cols-2">
            <div className="space-y-5">
              <FormSelect
                label="Subject"
                error={subjectError}
                disabled={isSubjectsLoading}
                placeholder={
                  isSubjectsLoading
                    ? "Loading subjects..."
                    : "Choose from Drop-down"
                }
                options={subjects.map((subject) => ({
                  value: subject.id,
                  label: subject.name,
                }))}
                {...register("selectedSubject")}
              />

              <FormSelect
                label="Topic"
                error={topicError}
                disabled={!selectedSubject || isTopicsLoading}
                placeholder={
                  !selectedSubject
                    ? "Select subject first"
                    : isTopicsLoading
                      ? "Loading topics..."
                      : "Choose from Drop-down"
                }
                options={topics.map((topic) => ({
                  value: topic.id,
                  label: topic.name,
                }))}
                {...register("selectedTopic")}
              />

              <FormInput
                label="Duration (Minutes)"
                type="number"
                min={1}
                placeholder="Enter the time"
                showPlaceholderStyles
                {...register("duration")}
              />
            </div>

            <div className="space-y-5">
              <FormInput
                label="Name of Test"
                type="text"
                placeholder="Enter name of Test"
                showPlaceholderStyles
                error={testNameError}
                {...register("testName", {
                  onChange: (event) => handleTestNameChange(event.target.value),
                })}
              />

              <FormSelect
                label="Sub Topic"
                error={subTopicError}
                disabled={!selectedTopic || isSubTopicsLoading}
                placeholder={
                  !selectedTopic
                    ? "Select topic first"
                    : isSubTopicsLoading
                      ? "Loading sub topics..."
                      : "Choose from Drop-down"
                }
                options={subTopics.map((subTopic) => ({
                  value: subTopic.id,
                  label: subTopic.name,
                }))}
                {...register("selectedSubTopic")}
              />

              <fieldset className="block">
                <legend className={formLabelClass}>Test Difficulty Level</legend>
                <div className="flex h-11 items-center gap-8 sm:gap-10">
                  {difficultyLevels.map((level) => (
                    <label
                      key={level}
                      className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#434d5f]"
                    >
                      <input
                        type="radio"
                        value={level}
                        {...register("difficulty")}
                        className="h-4 w-4 border-[#97a7cb] text-[#5576e8] focus:ring-[#5576e8]/30"
                      />
                      {level}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          <h2 className="mt-8 text-sm font-semibold text-[#3e475a]">
            Marking Scheme:
          </h2>

          <div className="mt-4 flex flex-col gap-5 xl:flex-row xl:items-end xl:gap-8">
            <div className="grid max-w-lg grid-cols-3 gap-4">
              <FormInput
                label="Wrong Answer"
                type="number"
                {...register("wrongMarks")}
              />

              <FormInput
                label="Unattempted"
                type="number"
                {...register("unattemptMarks")}
              />

              <FormInput
                label="Correct Answer"
                type="number"
                {...register("correctMarks")}
              />
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                label="No of Questions"
                type="number"
                min={1}
                placeholder="Ex: 25"
                showPlaceholderStyles
                {...register("totalQuestions")}
              />

              <FormInput
                label="Total Marks"
                type="number"
                min={1}
                placeholder="Ex:250 Marks"
                showPlaceholderStyles
                {...register("totalMarks")}
              />
            </div>
          </div>

          <div className="mt-10 flex items-center justify-end gap-3 border-t border-[#eef1f7] pt-6">
            <button
              type="button"
              onClick={handleReset}
              className="h-10 min-w-28 rounded-md border border-[#d9dfec] bg-white px-6 text-sm font-medium text-[#5d7df1] transition hover:bg-[#f8faff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(testNameError) || isSubmitting}
              className="h-10 min-w-28 rounded-md bg-[#6d7ee8] px-6 text-sm font-semibold text-white transition hover:bg-[#5d6fd6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Next"}
            </button>
          </div>
        </form>
      </section>
    </MainLayout>
  );
}

export default TestCreation;
