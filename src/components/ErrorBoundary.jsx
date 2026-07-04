import { Component } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error Boundary caught:', error);
    console.error('Error Info:', errorInfo);
    // Log to monitoring service here
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0d1320]/80 backdrop-blur-xl border border-red-500/30 rounded-3xl p-8 text-center">
            <AlertCircle className="mx-auto mb-4 text-red-400" size={48} />
            <h2 className="text-xl font-bold text-white mb-2">حدث خطأ ما 😞</h2>
            <p className="text-gray-400 mb-6 text-sm">
              عذراً، حدثت مشكلة غير متوقعة. يرجى المحاولة مجدداً.
            </p>
            <button
              onClick={this.reset}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-500/20 transition-all"
            >
              <RefreshCw size={18} />
              حاول مجدداً
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
