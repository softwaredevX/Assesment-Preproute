import type { ReactNode } from 'react'
import PageSubHeader from './PageSubHeader'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

type MainLayoutProps = {
  children: ReactNode
  breadcrumb?: string
  headerAction?: ReactNode
}

function MainLayout({ children, breadcrumb, headerAction }: MainLayoutProps) {
  const showSubHeader = Boolean(breadcrumb || headerAction)

  return (
    <div className="flex min-h-screen bg-[#eef1f7]">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        {showSubHeader && <PageSubHeader breadcrumb={breadcrumb} action={headerAction} />}
        <main className="flex-1 p-4">{children}</main>
      </div>
    </div>
  )
}

export default MainLayout
