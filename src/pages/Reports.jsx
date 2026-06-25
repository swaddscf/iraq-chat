import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Flag, Loader2, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatDateSeparator } from '../lib/utils';

const STATUS_LABELS = {
  pending: { label: 'قيد المراجعة', color: 'text-yellow-400', bg: 'bg-yellow-500/10', icon: Clock },
  reviewed: { label: 'تمت المراجعة', color: 'text-blue-400', bg: 'bg-blue-500/10', icon: CheckCircle },
  resolved: { label: 'تم الحل', color: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: CheckCircle },
  dismissed: { label: 'مرفوض', color: 'text-gray-400', bg: 'bg-gray-500/10', icon: AlertCircle },
};

export default function Reports() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      const res = await fetch(`/api/reports?user_id=${user.id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) setReports(data);
    } catch (err) {
      console.error('Reports fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  return (
    <div className="min-h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-yellow-500/5 rounded-full blur-[100px]" />
      </div>
      <div className="relative z-10 max-w-2xl mx-auto pb-8">
        <div className="sticky top-0 z-20 bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate('/settings')} className="text-gray-400 hover:text-emerald-400 transition-colors"><ArrowLeft size={20} /></button>
          <h1 className="text-white font-bold text-lg">بلاغاتي</h1>
        </div>

        <div className="px-4 mt-6">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 size={28} className="text-emerald-500 animate-spin" /></div>
          ) : reports.length === 0 ? (
            <div className="flex flex-col items-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4"><Flag size={28} className="text-gray-600" /></div>
              <h3 className="text-white font-bold text-base mb-1">لا توجد بلاغات</h3>
              <p className="text-gray-500 text-sm">لم تقم بالإبلاغ عن أي رسالة بعد</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map(report => {
                const status = STATUS_LABELS[report.status] || STATUS_LABELS.pending;
                const StatusIcon = status.icon;
                return (
                  <motion.div
                    key={report.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 rounded-2xl border border-white/10 p-4"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Flag size={16} className="text-yellow-400" />
                        <span className="text-white font-semibold text-sm">{report.reason}</span>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${status.bg} ${status.color} flex items-center gap-1`}>
                        <StatusIcon size={10} /> {status.label}
                      </span>
                    </div>
                    {report.reported_username && (
                      <p className="text-xs text-gray-400 mb-1">ضد: <span className="text-gray-300">@{report.reported_username}</span></p>
                    )}
                    {report.message_text && (
                      <p className="text-xs text-gray-500 bg-white/5 rounded-lg p-2 mb-2 max-h-20 overflow-y-auto">{report.message_text}</p>
                    )}
                    {report.details && (
                      <p className="text-xs text-gray-400 mb-2">التفاصيل: {report.details}</p>
                    )}
                    <p className="text-xs text-gray-600">{formatDateSeparator(report.created_at)}</p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
