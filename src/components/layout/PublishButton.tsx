type PublishButtonProps = {
  onClick: () => void
  disabled?: boolean
  label?: string
}

function PublishButton({ onClick, disabled = false, label = 'Publish' }: PublishButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="h-9 rounded-lg bg-[#6d7ee8] px-6 text-sm font-semibold text-white transition hover:bg-[#5d6fd6] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {label}
    </button>
  )
}

export default PublishButton
