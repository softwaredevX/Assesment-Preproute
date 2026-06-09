import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

type RichTextEditorProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minHeight?: number
}

function normalizeHtml(html: string) {
  const trimmed = html.trim()
  if (!trimmed || trimmed === '<br>' || trimmed === '<div><br></div>') return ''
  return html
}

export function getPlainTextFromHtml(html: string) {
  if (!html) return ''
  const div = document.createElement('div')
  div.innerHTML = html
  return (div.textContent ?? div.innerText ?? '').trim()
}

function ToolbarButton({
  label,
  title,
  active,
  onClick,
  children,
}: {
  label: string
  title: string
  active?: boolean
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={label}
      onMouseDown={(event) => {
        event.preventDefault()
        onClick()
      }}
      className={`flex h-8 min-w-8 items-center justify-center rounded border px-2 text-xs text-[#5e6779] transition-colors ${
        active
          ? 'border-[#7f9eff] bg-[#eef2ff] text-[#4f6fe8]'
          : 'border-[#e3e8f3] bg-white hover:bg-[#f3f5fa]'
      }`}
    >
      {children ?? label}
    </button>
  )
}

function IconItalic() {
  return <span className="text-sm italic">I</span>
}

function IconBold() {
  return <span className="text-sm font-bold">B</span>
}

function IconUnderline() {
  return <span className="text-sm underline">U</span>
}

function IconStrike() {
  return <span className="text-sm line-through">S</span>
}

function IconLink() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M6.5 9.5L9.5 6.5M7.2 5.3l1.4-1.4a2.5 2.5 0 013.5 3.5l-1.4 1.4M8.8 10.7l-1.4 1.4a2.5 2.5 0 01-3.5-3.5l1.4-1.4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconAlignLeft() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <rect x="2" y="3" width="10" height="1.5" rx="0.5" />
      <rect x="2" y="7" width="7" height="1.5" rx="0.5" />
      <rect x="2" y="11" width="9" height="1.5" rx="0.5" />
    </svg>
  )
}

function IconAlignCenter() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <rect x="3" y="3" width="10" height="1.5" rx="0.5" />
      <rect x="4.5" y="7" width="7" height="1.5" rx="0.5" />
      <rect x="3.5" y="11" width="9" height="1.5" rx="0.5" />
    </svg>
  )
}

function IconAlignRight() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <rect x="4" y="3" width="10" height="1.5" rx="0.5" />
      <rect x="7" y="7" width="7" height="1.5" rx="0.5" />
      <rect x="5" y="11" width="9" height="1.5" rx="0.5" />
    </svg>
  )
}

function IconBulletList() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <circle cx="3" cy="4" r="1.2" />
      <circle cx="3" cy="8" r="1.2" />
      <circle cx="3" cy="12" r="1.2" />
      <rect x="6" y="3.2" width="8" height="1.5" rx="0.5" />
      <rect x="6" y="7.2" width="8" height="1.5" rx="0.5" />
      <rect x="6" y="11.2" width="8" height="1.5" rx="0.5" />
    </svg>
  )
}

function IconMathGrid() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1" />
      <text x="4.2" y="6.5" fontSize="4" fill="currentColor">+</text>
      <text x="10" y="6.5" fontSize="4" fill="currentColor">-</text>
      <text x="4" y="12.5" fontSize="4" fill="currentColor">×</text>
      <text x="10" y="12.5" fontSize="4" fill="currentColor">÷</text>
    </svg>
  )
}

function IconEquals() {
  return <span className="text-sm font-medium">=</span>
}

function IconImage() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5.5" cy="6.5" r="1.2" fill="currentColor" />
      <path d="M3.5 11.5L6.5 8.5L8.5 10L11 7.5L12.5 11.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 4.5h1.5v1.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

function IconFormula() {
  return <span className="text-[11px] font-semibold italic">fx</span>
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Type here',
  minHeight = 160,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const colorInputRef = useRef<HTMLInputElement>(null)
  const [showMathMenu, setShowMathMenu] = useState(false)
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({})

  const syncValue = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return
    onChange(normalizeHtml(editor.innerHTML))
  }, [onChange])

  const refreshActiveFormats = useCallback(() => {
    setActiveFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      justifyLeft: document.queryCommandState('justifyLeft'),
      justifyCenter: document.queryCommandState('justifyCenter'),
      justifyRight: document.queryCommandState('justifyRight'),
    })
  }, [])

  const runCommand = useCallback(
    (command: string, commandValue?: string) => {
      editorRef.current?.focus()
      document.execCommand(command, false, commandValue)
      syncValue()
      refreshActiveFormats()
    },
    [refreshActiveFormats, syncValue],
  )

  const insertText = useCallback(
    (text: string) => {
      editorRef.current?.focus()
      document.execCommand('insertText', false, text)
      syncValue()
      refreshActiveFormats()
    },
    [refreshActiveFormats, syncValue],
  )

  const handleLink = () => {
    const url = window.prompt('Enter link URL')
    if (!url) return
    runCommand('createLink', url)
  }

  const handleColor = (color: string) => {
    runCommand('foreColor', color)
  }

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : ''
      if (!src) return
      runCommand('insertImage', src)
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const handleFormula = () => {
    const formula = window.prompt('Enter formula (e.g. x^2 + y = 0)')
    if (!formula) return
    insertText(formula)
  }

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    const nextValue = value || ''
    if (editor.innerHTML !== nextValue) {
      editor.innerHTML = nextValue
    }
  }, [value])

  return (
    <div className="overflow-hidden rounded-b-md border border-[#d9dfec]">
      <div className="flex flex-wrap items-center gap-1 rounded-t-md border-b border-[#d9dfec] bg-[#f8f9fc] p-2">
        <ToolbarButton label="Italic" title="Italic" active={activeFormats.italic} onClick={() => runCommand('italic')}>
          <IconItalic />
        </ToolbarButton>
        <ToolbarButton label="Bold" title="Bold" active={activeFormats.bold} onClick={() => runCommand('bold')}>
          <IconBold />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          title="Underline"
          active={activeFormats.underline}
          onClick={() => runCommand('underline')}
        >
          <IconUnderline />
        </ToolbarButton>
        <ToolbarButton
          label="Strikethrough"
          title="Strikethrough"
          active={activeFormats.strikeThrough}
          onClick={() => runCommand('strikeThrough')}
        >
          <IconStrike />
        </ToolbarButton>
        <ToolbarButton label="Link" title="Insert link" onClick={handleLink}>
          <IconLink />
        </ToolbarButton>

        <div className="relative">
          <ToolbarButton
            label="Text color"
            title="Text color"
            onClick={() => colorInputRef.current?.click()}
          >
            <span className="block h-3.5 w-3.5 rounded-sm bg-[#434d5f]" />
          </ToolbarButton>
          <input
            ref={colorInputRef}
            type="color"
            defaultValue="#434d5f"
            className="pointer-events-none absolute h-0 w-0 opacity-0"
            onChange={(event) => handleColor(event.target.value)}
            tabIndex={-1}
            aria-hidden
          />
        </div>

        <ToolbarButton
          label="Align left"
          title="Align left"
          active={activeFormats.justifyLeft}
          onClick={() => runCommand('justifyLeft')}
        >
          <IconAlignLeft />
        </ToolbarButton>
        <ToolbarButton
          label="Align center"
          title="Align center"
          active={activeFormats.justifyCenter}
          onClick={() => runCommand('justifyCenter')}
        >
          <IconAlignCenter />
        </ToolbarButton>
        <ToolbarButton
          label="Align right"
          title="Align right"
          active={activeFormats.justifyRight}
          onClick={() => runCommand('justifyRight')}
        >
          <IconAlignRight />
        </ToolbarButton>
        <ToolbarButton
          label="Bullet list"
          title="Bullet list"
          active={activeFormats.insertUnorderedList}
          onClick={() => runCommand('insertUnorderedList')}
        >
          <IconBulletList />
        </ToolbarButton>

        <div className="ml-1 flex items-center gap-1 rounded-md border border-[#e3e8f3] bg-white p-1">
          <div className="relative">
            <ToolbarButton label="Math symbols" title="Insert math symbol" onClick={() => setShowMathMenu((prev) => !prev)}>
              <IconMathGrid />
            </ToolbarButton>
            {showMathMenu && (
              <div className="absolute left-0 top-full z-20 mt-1 grid grid-cols-2 gap-1 rounded-md border border-[#d9dfec] bg-white p-1 shadow-md">
                {['+', '-', '×', '÷', '±', '≠', '≤', '≥'].map((symbol) => (
                  <button
                    key={symbol}
                    type="button"
                    className="h-8 w-8 rounded text-sm text-[#434d5f] hover:bg-[#f3f5fa]"
                    onMouseDown={(event) => {
                      event.preventDefault()
                      insertText(symbol)
                      setShowMathMenu(false)
                    }}
                  >
                    {symbol}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ToolbarButton label="Equals" title="Insert equals" onClick={() => insertText(' = ')}>
            <IconEquals />
          </ToolbarButton>
          <ToolbarButton label="Insert image" title="Insert image" onClick={() => imageInputRef.current?.click()}>
            <IconImage />
          </ToolbarButton>
          <ToolbarButton label="Formula" title="Insert formula" onClick={handleFormula}>
            <IconFormula />
          </ToolbarButton>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageSelect}
        />
      </div>

      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-placeholder={placeholder}
        data-placeholder={placeholder}
        onInput={syncValue}
        onBlur={syncValue}
        onKeyUp={refreshActiveFormats}
        onMouseUp={refreshActiveFormats}
        style={{ minHeight }}
        className="rich-text-editor w-full px-3 py-3 text-sm text-[#2f3643] outline-none focus:ring-2 focus:ring-[#7f9eff]/20 [&_img]:max-h-48 [&_img]:max-w-full [&_ul]:list-disc [&_ul]:pl-5"
      />
    </div>
  )
}
