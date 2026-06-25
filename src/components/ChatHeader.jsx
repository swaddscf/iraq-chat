import { motion } from 'framer-motion';
import { Users, Wifi, Settings, User as UserIcon, Search, ArrowDown, Film, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ChatHeader({
  totalUsers, onlineUsers, typingUsers,
  onShowOnlineUsers, onToggleSearch, searchOpen, unreadCount, onScrollToBottom
}) {
  const navigate = useNavigate();

  return (
    <div className="bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onShowOnlineUsers}
          className="relative flex-shrink-0"
          title="المستخدمون المتصلون"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.39 5.07L2 22l4.93-1.39C8.42 21.5 10.15 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 4c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08s5.97 1.09 6 3.08c-1.29 1.94-3.5 3.22-6 3.22z"/>
            </svg>
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#0d1320] flex items-center justify-center">
            <span className="text-[7px] text-white font-bold">{onlineUsers}</span>
          </div>
        </button>
        <div className="min-w-0">
          <h1 className="text-white font-bold text-sm sm:text-base truncate flex items-center gap-1.5">
            <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Iraq Chat</span>
            <span className="text-gray-500 font-normal text-xs hidden sm:inline">• دردشة عامة</span>
          </h1>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-gray-400">
            {typingUsers.length > 0 ? (
              <motion.span
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex items-center gap-1 text-emerald-400"
              >
                <span className="flex gap-0.5">
                  <span className="w-1 h-1 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
                {typingUsers.length === 1 ? `${typingUsers[0]} يكتب...` : `${typingUsers.length} يكتبون...`}
              </motion.span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <Users size={11} className="text-gray-500" />
                  {totalUsers}
                </span>
                <span className="w-px h-3 bg-white/10" />
                <span className="flex items-center gap-1 text-green-400">
                  <Wifi size={11} />
                  {onlineUsers} متصل
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        {unreadCount > 0 && (
          <button
            onClick={onScrollToBottom}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 flex items-center justify-center text-emerald-400 transition-colors"
            title="الرسائل غير المقروءة"
          >
            <ArrowDown size={18} />
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </button>
        )}
        <button
          onClick={() => navigate('/friends')}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-sky-500/20 to-blue-500/20 hover:from-sky-500/30 hover:to-blue-500/30 flex items-center justify-center text-sky-400 hover:text-sky-300 transition-colors"
          title="المحادثات الخاصة"
        >
          <MessageSquare size={18} />
        </button>
        <button
          onClick={() => navigate('/reels')}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-rose-500/20 to-amber-500/20 hover:from-rose-500/30 hover:to-amber-500/30 flex items-center justify-center text-rose-400 hover:text-rose-300 transition-colors"
          title="Reels"
        >
          <Film size={18} />
        </button>
        <button
          onClick={onToggleSearch}
          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-colors ${
            searchOpen ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-emerald-400'
          }`}
          title="بحث"
        >
          <Search size={18} />
        </button>
        <button
          onClick={() => navigate('/profile')}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-300 hover:text-emerald-400 transition-colors"
          title="الملف الشخصي"
        >
          <UserIcon size={18} />
        </button>
        <button
          onClick={() => navigate('/settings')}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-300 hover:text-emerald-400 transition-colors"
          title="الإعدادات"
        >
          <Settings size={18} />
        </button>
      </div>
    </div>
  );
}
