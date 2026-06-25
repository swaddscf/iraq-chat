import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Search, Clock } from 'lucide-react';
import { EMOJI_CATEGORIES } from '../lib/utils';
import { getRecentEmojis } from '../lib/storage';

export default function EmojiPicker({ onSelect, onClose }) {
  const [activeCategory, setActiveCategory] = useState(Object.keys(EMOJI_CATEGORIES)[0]);
  const [search, setSearch] = useState('');
  const recent = getRecentEmojis();

  const getEmojis = () => {
    if (search) return Object.values(EMOJI_CATEGORIES).flat();
    return EMOJI_CATEGORIES[activeCategory] || [];
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="bg-[#0d1320] border-t border-white/10 shadow-2xl z-40 max-h-[50vh] overflow-hidden flex flex-col"
    >
      <div className="p-3 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-white font-semibold text-sm">الإيموجي</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="relative mb-2">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." className="w-full pr-9 pl-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm outline-none focus:border-emerald-500/50" />
        </div>
        {!search && recent.length > 0 && (
          <div className="mb-2">
            <div className="flex items-center gap-1 text-xs text-gray-500 mb-1"><Clock size={10} /> الأخيرة</div>
            <div className="flex flex-wrap gap-1">
              {recent.slice(0, 12).map((emoji, i) => (
                <button key={i} onClick={() => onSelect(emoji)} className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg transition-colors">{emoji}</button>
              ))}
            </div>
          </div>
        )}
        {!search && (
          <div className="flex gap-1 mb-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {Object.keys(EMOJI_CATEGORIES).map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${activeCategory === cat ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-400'}`}>{cat}</button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-8 sm:grid-cols-10 gap-1 px-3 pb-3 overflow-y-auto flex-1">
        {getEmojis().map((emoji, i) => (
          <button key={i} onClick={() => onSelect(emoji)} className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-lg transition-colors">{emoji}</button>
        ))}
      </div>
    </motion.div>
  );
}
