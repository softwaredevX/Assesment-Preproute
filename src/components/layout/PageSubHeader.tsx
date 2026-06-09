import type { ReactNode } from 'react'

type PageSubHeaderProps = {
  breadcrumb?: string
  action?: ReactNode
}

function PageSubHeader({ breadcrumb, action }: PageSubHeaderProps) {
  if (!breadcrumb && !action) return null

  return (
    <section className="flex min-h-[52px] items-center justify-between gap-4 border-b border-[#e0e0e0] bg-white px-6">
      {breadcrumb ? (
        <p className="min-w-0 truncate text-sm text-[#5e6779]">{breadcrumb}</p>
      ) : (
        <span />
      )}
      {action ? <div className="shrink-0">{action}</div> : null}
    </section>
  )
}

export default PageSubHeader
