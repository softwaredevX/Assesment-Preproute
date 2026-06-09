import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import logo from '../../assets/logo.svg'

type MenuItem = {
  id: string
  label: string
  path: string
  end?: boolean
  icon: ReactNode
}

function DashboardIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <path
        d="M3 14L7 10L10 13L14 8L17 11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 8H17V11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function TestCreationIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <rect
        x="3.5"
        y="3.5"
        width="13"
        height="13"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12.5 4.5L6 11L5 13L7 12L13.5 5.5L12.5 4.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function TestTrackingIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <path
        d="M6 4.5H13.5L15.5 6.5V15.5H6V4.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 4.5V3H11.5V4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="13" cy="13" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M14.5 14.5L16 16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

const menuItems: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    end: true,
    icon: <DashboardIcon />,
  },
  {
    id: 'test-creation',
    label: 'Test Creation',
    path: '/test-creation',
    icon: <TestCreationIcon />,
  },
  {
    id: 'test-tracking',
    label: 'Test Tracking',
    path: '/test-tracking',
    end: true,
    icon: <TestTrackingIcon />,
  },
]

function Sidebar() {
  return (
    <aside className="hidden w-[240px] shrink-0 flex-col border-r border-[#e5e7eb] bg-white lg:flex">
      <div className="px-5 pb-2 pt-6">
        <img src={logo} alt="PrepRoute" className="h-9 w-auto" />
      </div>

      <nav className="flex-1 py-4" aria-label="Main navigation">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'group relative mx-3 flex items-center gap-3 rounded-lg py-2.5 pl-4 pr-3 text-sm transition-colors',
                    isActive
                      ? 'bg-[#eef2ff] font-medium text-[#3d4fc4]'
                      : 'font-normal text-[#6b7280] hover:bg-[#f8f9fc] hover:text-[#4b5563]',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute -left-3 top-1/2 h-9 w-1 -translate-y-1/2 rounded-r-full bg-[#1b3a8c]"
                        aria-hidden
                      />
                    )}
                    <span
                      className={
                        isActive ? 'text-[#3d4fc4]' : 'text-[#9ca3af] group-hover:text-[#6b7280]'
                      }
                    >
                      {item.icon}
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

export default Sidebar
