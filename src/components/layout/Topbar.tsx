import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import userImage from '../../assets/user.png'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import { logout } from '../../redux/slices/authSlice'

type TopbarProps = {
  headerAction?: ReactNode
}

function formatRole(role: string) {
  if (!role) return ''
  return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M9 2.25c-2.07 0-3.75 1.68-3.75 3.75v2.14c0 .62-.25 1.22-.69 1.66L3.94 11.1c-.28.28-.44.66-.44 1.06h10.99c0-.4-.16-.78-.44-1.06l-.62-.62A2.35 2.35 0 0 1 12.75 8.14V6c0-2.07-1.68-3.75-3.75-3.75Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M7.13 13.5a1.87 1.87 0 0 0 3.74 0"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CaretDownIcon() {
  return (
    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden className="shrink-0">
      <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function UserAvatar({ name }: { name: string }) {
  return (
    <img
      src={userImage}
      alt={name}
      className="h-10 w-10 shrink-0 rounded-full border border-[#e0e0e0] object-cover"
    />
  )
}

function Topbar({ headerAction }: TopbarProps) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)
  const userName = user?.name ?? 'User'
  const userRole = formatRole(user?.role ?? '')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isMenuOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isMenuOpen])

  const handleLogout = () => {
    dispatch(logout())
    setIsMenuOpen(false)
    navigate('/login')
  }

  return (
    <header className="border-t-4 border-[#2c3e50] border-b border-[#e0e0e0] bg-white">
      <div className="flex h-[72px] items-center justify-end gap-5 px-6">
        {headerAction}

        <button
          type="button"
          aria-label="Notifications"
          className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#e0e0e0] bg-white text-[#5e6779] transition-colors hover:bg-[#f8f9fc]"
        >
          <BellIcon />
          <span
            className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#22c55e] ring-2 ring-white"
            aria-hidden
          />
        </button>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-expanded={isMenuOpen}
            aria-haspopup="menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex items-center gap-3 rounded-md py-1 pl-0 pr-1 transition-colors hover:bg-[#f8f9fc]"
          >
            <UserAvatar name={userName} />
            <div className="text-left">
              <p className="text-sm font-bold leading-tight text-[#333333]">{userName}</p>
              {userRole && (
                <p className="mt-0.5 text-xs leading-tight text-[#777777]">{userRole}</p>
              )}
            </div>
            <span className="text-[#333333]">
              <CaretDownIcon />
            </span>
          </button>

          {isMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-2 min-w-[160px] overflow-hidden rounded-md border border-[#e0e0e0] bg-white py-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full px-4 py-2.5 text-left text-sm text-[#333333] hover:bg-[#f8f9fc]"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Topbar
