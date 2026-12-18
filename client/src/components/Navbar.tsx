import { Link, NavLink, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, CalendarCheck, Store, ShieldCheck, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#1C1917] text-[#FAF7F2]'
        : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE9E0]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFD3] bg-[#FAF7F2]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B84A27] text-white shadow-sm transition-transform group-hover:scale-105">
            <UtensilsCrossed className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-[#1C1917]">
            QuickDine
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          {user && (
            <NavLink to="/bookings" className={navLinkClass}>
              <CalendarCheck className="h-4 w-4" />
              My Bookings
            </NavLink>
          )}
          {(user?.role === 'owner' || user?.role === 'admin') && (
            <NavLink to="/owner" className={navLinkClass}>
              <Store className="h-4 w-4" />
              Owner Studio
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-sm">
                <span className="font-medium text-[#1C1917]">{user.name}</span>
                <span className="rounded-full bg-[#EFE9E0] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#B84A27]">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-sm font-medium text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#B84A27] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#9E3C1D] transition-colors"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden rounded-lg p-2 text-[#57534E] hover:bg-[#EFE9E0]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6DFD3] bg-[#FAF7F2] px-4 py-3 space-y-2">
          <div className="flex flex-col gap-1">
            {user && (
              <NavLink to="/bookings" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                My Bookings
              </NavLink>
            )}
            {(user?.role === 'owner' || user?.role === 'admin') && (
              <NavLink to="/owner" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Owner Studio
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Console
              </NavLink>
            )}
          </div>
          <div className="pt-2 border-t border-[#E6DFD3] flex items-center justify-between">
            {user ? (
              <>
                <span className="text-sm font-medium">
                  {user.name} ({user.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm font-semibold text-[#B84A27]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-[#E6DFD3] px-4 py-1.5 text-sm font-medium"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#B84A27] px-4 py-1.5 text-sm font-semibold text-white"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
