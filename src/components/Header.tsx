import { useState, useRef, useEffect } from 'react';
import { Menu, X, LogOut, User, PenLine } from 'lucide-react';
import type { UserProfile } from '../../shared/types.ts';

export type AppView = 'feed' | 'topics' | 'dashboard' | 'editor' | 'article';

interface HeaderProps {
  activeView: AppView;
  user: UserProfile | null;
  authReady: boolean;
  onNavigate: (view: AppView) => void;
  onStartWrite: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenProfile: () => void;
}

export function Header({
  activeView,
  user,
  authReady,
  onNavigate,
  onStartWrite,
  onSignIn,
  onSignOut,
  onOpenProfile,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm transition-colors py-1 border-b ${
      active
        ? 'text-[#1C1917] font-medium border-[#1E3A8A]'
        : 'text-[#5F5A52] border-transparent hover:text-[#1C1917] hover:border-[#CEC5B6]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#F7F4EE]/95 backdrop-blur-sm border-b border-[#E4DDD2]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigate('feed');
          }}
          className="font-serif text-[1.45rem] font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
        >
          Folio
        </button>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className={navLinkClass(activeView === 'feed' || activeView === 'article')}
          >
            Essays
          </button>
          <button
            type="button"
            onClick={() => onNavigate('topics')}
            className={navLinkClass(activeView === 'topics')}
          >
            Topics
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={navLinkClass(activeView === 'dashboard')}
          >
            My Work
          </button>
          <button
            type="button"
            onClick={onStartWrite}
            className={navLinkClass(activeView === 'editor')}
          >
            Write
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <span className="text-sm text-[#787166] whitespace-nowrap shrink-0">Loading…</span>
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 px-3 py-1.5 text-sm font-medium text-[#1C1917] border border-[#CEC5B6] bg-white hover:border-[#1C1917] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-5 h-5 rounded-full bg-[#1C1917] text-white text-[11px] flex items-center justify-center font-medium">
                    {user.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{user.displayName}</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E4DDD2] shadow-sm py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-[#E4DDD2]">
                    <p className="text-sm font-medium text-[#1C1917] truncate">{user.displayName}</p>
                    <p className="text-xs text-[#787166] font-mono truncate">@{user.handle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onStartWrite();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#1C1917] hover:bg-[#F7F4EE] flex items-center gap-2.5 transition-colors"
                  >
                    <PenLine className="w-4 h-4 text-[#5F5A52]" />
                    New essay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#1C1917] hover:bg-[#F7F4EE] flex items-center gap-2.5 transition-colors"
                  >
                    <User className="w-4 h-4 text-[#5F5A52]" />
                    Author profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#7F1D1D] hover:bg-[#F7F4EE] flex items-center gap-2.5 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4DDD2] bg-[#FBF9F5] px-5 py-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('feed');
            }}
            className="text-left text-sm font-medium text-[#1C1917] py-1.5"
          >
            Essays
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('topics');
            }}
            className="text-left text-sm font-medium text-[#1C1917] py-1.5"
          >
            Topics
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('dashboard');
            }}
            className="text-left text-sm font-medium text-[#1C1917] py-1.5"
          >
            My Work
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartWrite();
            }}
            className="text-left text-sm font-medium text-[#1E3A8A] py-1.5"
          >
            Write
          </button>
        </div>
      )}
    </header>
  );
}
