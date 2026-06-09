import { useForm } from 'react-hook-form'
import FormInput from '../../components/form/FormInput'
import type { LiveUntilOption, PublishSettingsDraft } from '../../redux/types/testCreation.types'

type LiveUntilPanelProps = {
  initialValues?: PublishSettingsDraft | null
  isSubmitting?: boolean
  onCancel: () => void
  onConfirm: (settings: PublishSettingsDraft) => void
}

type LiveUntilFormValues = PublishSettingsDraft

const liveUntilOptions: { value: LiveUntilOption; label: string }[] = [
  { value: 'always_available', label: 'Always Available' },
  { value: '1_week', label: '1 Week' },
  { value: '2_weeks', label: '2 Weeks' },
  { value: '3_weeks', label: '3 Weeks' },
  { value: '1_month', label: '1 Month' },
  { value: 'custom', label: 'Custom Duration' },
]

function LiveUntilPanel({ initialValues, isSubmitting = false, onCancel, onConfirm }: LiveUntilPanelProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LiveUntilFormValues>({
    defaultValues: {
      publishMode: initialValues?.publishMode ?? 'publish_now',
      liveUntil: initialValues?.liveUntil ?? 'custom',
      customEndDate: initialValues?.customEndDate ?? '',
      customEndTime: initialValues?.customEndTime ?? '',
      scheduledPublishDate: initialValues?.scheduledPublishDate ?? '',
      scheduledPublishTime: initialValues?.scheduledPublishTime ?? '',
    },
  })

  const publishMode = watch('publishMode')
  const liveUntil = watch('liveUntil')
  const submitError = errors.root?.message ?? ''

  const onSubmit = (data: LiveUntilFormValues) => {
    clearErrors('root')

    if (
      data.publishMode === 'schedule_publish' &&
      (!data.scheduledPublishDate || !data.scheduledPublishTime)
    ) {
      setError('root', { message: 'Please select schedule publish date and time' })
      return
    }

    if (data.liveUntil === 'custom' && (!data.customEndDate || !data.customEndTime)) {
      setError('root', { message: 'Please select custom end date and time' })
      return
    }

    onConfirm(data)
  }

  return (
    <section className="rounded-md border border-[#dbe1ee] bg-white p-6">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="inline-flex overflow-hidden rounded-md border border-[#dbe1ee] bg-[#f8faff]">
          <button
            type="button"
            onClick={() => setValue('publishMode', 'publish_now')}
            className={`px-5 py-2 text-sm transition ${
              publishMode === 'publish_now'
                ? 'bg-white font-medium text-[#2f3643]'
                : 'text-[#8a95aa] hover:text-[#5d6f9f]'
            }`}
          >
            Publish Now
          </button>
          <button
            type="button"
            onClick={() => setValue('publishMode', 'schedule_publish')}
            className={`border-l border-[#e3e8f3] px-5 py-2 text-sm transition ${
              publishMode === 'schedule_publish'
                ? 'bg-white font-medium text-[#2f3643]'
                : 'text-[#8a95aa] hover:text-[#5d6f9f]'
            }`}
          >
            Schedule Publish
          </button>
        </div>

        {publishMode === 'schedule_publish' && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormInput
              label="Publish Date"
              type="date"
              {...register('scheduledPublishDate')}
            />
            <FormInput
              label="Publish Time"
              type="time"
              {...register('scheduledPublishTime')}
            />
          </div>
        )}

        <div className="mt-6">
          <h3 className="text-base font-semibold text-[#2f3643]">Live Until</h3>
          <p className="mt-1 text-sm text-[#6d7585]">
            Choose how long this test should remain available on the platform.
          </p>
        </div>

        <div className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {liveUntilOptions.map((option) => (
            <label
              key={option.value}
              className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#434d5f]"
            >
              <input
                type="radio"
                value={option.value}
                {...register('liveUntil')}
                className="h-4 w-4 text-[#5576e8] focus:ring-[#5576e8]/30"
              />
              {option.label}
            </label>
          ))}
        </div>

        {liveUntil === 'custom' && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <FormInput
              label="End Date"
              type="date"
              placeholder="Select End Date"
              showPlaceholderStyles
              {...register('customEndDate')}
            />
            <FormInput
              label="End Time"
              type="time"
              placeholder="Select End Time"
              showPlaceholderStyles
              {...register('customEndTime')}
            />
          </div>
        )}

        {submitError && (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {submitError}
          </p>
        )}

        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="h-10 min-w-28 rounded-md border border-[#d9dfec] bg-white px-6 text-sm font-medium text-[#5d7df1] hover:bg-[#f8faff] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 min-w-28 rounded-md bg-[#5d7df1] px-6 text-sm font-semibold text-white hover:bg-[#4f70e8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Publishing...' : 'Confirm'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default LiveUntilPanel
