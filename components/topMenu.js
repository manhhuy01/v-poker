import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Setting from './setting';
import Deposit from './deposit';
import { removeFromTable } from '../api/poker';
import { useToasts } from 'react-toast-notifications';
import { useSoundEnabled } from '../hooks/useAppSound';

export default function TopMenu({ data, user, onLobbyClick, chatCount, onChatOpen }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const currentUser = data?.user || user;
  const { addToast } = useToasts();
  const [soundEnabled, toggleSound] = useSoundEnabled();

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        // Don't close if clicking inside a modal (Portal issues)
        if (event.target.closest('.modal-container')) return;
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const onLeaveRoom = () => {
    if (window.confirm('Bạn có chắc muốn đăng xuất?')) {
      document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      window.location.href = '/login';
    }
  }

  const onRemoveFromTable = async () => {
    if (window.confirm('Bạn có muốn rời khỏi bàn chơi (vẫn giữ đăng nhập)?')) {
      try {
        await removeFromTable({ userName: currentUser?.userName });
        setProfileOpen(false);
        addToast('Đã rời khỏi bàn chơi', { appearance: 'success' });
      } catch (err) {
        if (err?.response?.data?.error) {
          addToast(err?.response?.data?.error, { appearance: 'error' });
        }
      }
    }
  }

  return (
    <nav className="absolute top-0 left-0 w-full z-30 bg-gray-900/40 backdrop-blur-md border-b border-white/5 text-white px-3 sm:px-4 py-2 flex items-center justify-between gap-1 sm:gap-2">
      {/* min-w-0 lets this group shrink so the button row scrolls inside the header instead of widening the page on mobile */}
      <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4 min-w-0 flex-1">
        <div className="text-xl font-black italic tracking-tighter text-white shrink-0">V-POKER</div>
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-1 min-w-0">
          <button 
            onClick={onLobbyClick}
            className="px-2.5 sm:px-3 py-2 rounded-lg text-[13px] font-bold bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95 whitespace-nowrap"
          >
            Phòng chờ
          </button>
          
          <button 
            onClick={onChatOpen}
            className="relative px-2.5 sm:px-3 py-2 rounded-lg text-[13px] font-bold bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95 flex items-center sm:space-x-2 whitespace-nowrap"
          >
            <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span className="hidden sm:inline-block">Trò chuyện</span>
          </button>

          {currentUser?.userName && (
            <Link
              href={`/recap/${encodeURIComponent(currentUser.userName)}`}
              title="Recap 2026 của bạn"
              // Hidden on phones to keep the header within the viewport; the profile menu has the same link.
              className="hidden sm:inline-block px-3 py-2 rounded-lg text-[13px] font-bold bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white transition-all hover:brightness-110 active:scale-95 whitespace-nowrap"
            >
              🎉<span className="hidden sm:inline"> Recap 2026</span>
            </Link>
          )}

          <button
            onClick={toggleSound}
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            aria-pressed={!soundEnabled}
            className="px-2.5 sm:px-3 py-2 rounded-lg text-[13px] font-bold bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95 flex items-center whitespace-nowrap"
          >
            <svg className={`w-4 h-4 ${soundEnabled ? 'text-indigo-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5L6 9H2v6h4l5 4V5z" />
              {soundEnabled ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9l6 6m0-6l-6 6" />
              )}
            </svg>
          </button>

        </div>
      </div>

      <div className="flex items-center space-x-4 relative shrink-0" ref={dropdownRef}>
        <button 
          onClick={() => setProfileOpen(!profileOpen)}
          className={`flex items-center space-x-1.5 sm:space-x-2 px-1.5 sm:px-3 py-2 rounded-xl transition-all ${profileOpen ? 'bg-white/10' : 'hover:bg-white/10'}`}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-xs shadow-lg">
            {currentUser?.userName?.[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col items-start leading-tight hidden sm:flex">
            <span className="text-sm font-bold tracking-tight">{currentUser?.userName}</span>
            <span className="text-[10px] font-bold text-emerald-400">{(currentUser?.accBalance || 0).toLocaleString()}</span>
          </div>
          <svg className={`w-4 h-4 transition-transform duration-300 ${profileOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {profileOpen && (
          <div className="absolute top-full right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-x-hidden overflow-y-auto bg-gray-900 border border-white/10 rounded-2xl shadow-2xl py-2">
            <div className="px-4 py-2 border-b border-white/5 mb-2">
              <p className="text-[10px] uppercase font-black tracking-widest text-gray-500">Người chơi</p>
              <p className="text-sm font-bold truncate leading-none">{currentUser?.userName}</p>
              <p className="text-[11px] font-bold text-emerald-400 mt-1">{(currentUser?.accBalance || 0).toLocaleString()}</p>
            </div>
            
            <Deposit user={currentUser} variant="menuItem" />

            <Link href="/report" className="flex items-center space-x-3 px-4 py-3 text-sm font-medium hover:bg-white/5 transition-colors">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Thống kê (Report)</span>
            </Link>

            {currentUser?.userName && (
              <Link href={`/recap/${encodeURIComponent(currentUser.userName)}`} className="flex items-center space-x-3 px-4 py-3 text-sm font-medium hover:bg-white/5 transition-colors">
                <span className="w-5 text-center">🎉</span>
                <span>Recap 2026 của bạn</span>
              </Link>
            )}
            <Link href="/recap" className="flex items-center space-x-3 px-4 py-3 text-sm font-medium hover:bg-white/5 transition-colors">
              <span className="w-5 text-center">🏆</span>
              <span>Recap 2026 cả bàn</span>
            </Link>

            {data?.user?.isDealer && (
              <Setting data={data?.setting} />
            )}

            <button 
              onClick={onRemoveFromTable}
              className="w-full text-left px-4 py-3 text-sm font-medium hover:bg-white/5 transition-colors flex items-center space-x-3"
            >
               <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Rời khỏi bàn</span>
            </button>
            
            <div className="border-t border-white/5 mt-2 pt-1">
              <button 
                onClick={onLeaveRoom}
                className="w-full text-left px-4 py-3 text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center space-x-3"
              >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Thoát</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
