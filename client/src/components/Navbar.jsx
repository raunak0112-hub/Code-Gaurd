
import { Link, useLocation } from 'react-router-dom'
import {
  ShieldCheck,
  Upload,
  History
} from 'lucide-react'

export default function Navbar() {
  const { pathname } = useLocation()

  const linkClass = (path) =>
    `flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition ${
      pathname === path
        ? 'bg-[#383838] text-[#ffa116]'
        : 'text-[#a3a3a3] hover:text-white hover:bg-[#333333]'
    }`

  return (
    <header className="border-b border-[#333333] bg-[#282828] sticky top-0 z-50">

      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">

        <Link to="/" className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#ffa116]" />

          <div>
            <span className="font-semibold text-base text-white tracking-tight">
              CodeGuard
            </span>

            <p className="text-[10px] text-[#8a8a8a]">
              Source Code Plagiarism Detector
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-2">

          <Link to="/" className={linkClass('/')}>
            <Upload className="w-4 h-4" />
            New Analysis
          </Link>

          <Link
            to="/history"
            className={linkClass('/history')}
          >
            <History className="w-4 h-4" />
            History
          </Link>

        </nav>

      </div>
    </header>
  )
}
