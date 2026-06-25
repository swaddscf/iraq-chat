import { Component } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0e1a] flex flex-col items-center justify-center p-6 text-center">
          <motion.div
            initial={{ scale: 0, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mb-6"
          >
            <AlertTriangle size={40} className="text-red-400" />
          </motion.div>
          <h1 className="text-white font-bold text-xl mb-2">حدث خطأ ما</h1>
          <p className="text-gray-400 text-sm mb-6 max-w-sm">نعتذر، حدث خطأ غير متوقع. يرجى إعادة المحاولة.</p>
          {this.state.error && (
            <pre className="text-xs text-gray-600 bg-white/5 p-3 rounded-xl mb-4 max-w-sm overflow-auto max-h-32 text-left" dir="ltr">
              {this.state.error.message || String(this.state.error)}
            </pre>
          )}
          <div className="flex gap-3">
            <button onClick={this.handleRetry} className="px-5 py-2.5 rounded-xl bg-white/5 text-gray-300 font-medium text-sm hover:bg-white/10 transition-colors">إعادة المحاولة</button>
            <button onClick={this.handleReload} className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity text-sm">
              <RefreshCw size={16} /> الصفحة الرئيسية
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
