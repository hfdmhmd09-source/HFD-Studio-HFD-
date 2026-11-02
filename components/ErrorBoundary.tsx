import React from 'react';
import { sceneImageService } from '../services/sceneImageService';
import { AlertCircle, RefreshCw, Copy, Check } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  fallbackTitle?: string;
  scope?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isCopied: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isCopied: false,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || error?.toString() || 'Unknown Error',
      isCopied: false,
    };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`[ErrorBoundary caught in ${this.props.scope || 'App'}]:`, error, errorInfo);
    // CRITICAL: Stop all background queues, fetch requests, and active timers immediately
    try {
      sceneImageService.stopGeneration();
    } catch (e) {
      console.warn('Failed to stop scene generation on error:', e);
    }
  }

  componentDidMount() {
    if (typeof window !== 'undefined') {
      window.addEventListener('error', this.handleGlobalError);
      window.addEventListener('unhandledrejection', this.handleUnhandledRejection);
    }
  }

  componentWillUnmount() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('error', this.handleGlobalError);
      window.removeEventListener('unhandledrejection', this.handleUnhandledRejection);
    }
  }

  private handleGlobalError = (event: ErrorEvent) => {
    console.warn('[Global Window Error Handler]:', event.error || event.message);
    try {
      sceneImageService.stopGeneration();
    } catch {}
  };

  private handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    console.warn('[Unhandled Rejection Handler]:', event.reason);
    try {
      sceneImageService.stopGeneration();
    } catch {}
  };

  private handleCopyError = () => {
    const textToCopy = `Error in ${this.props.scope || 'App'}: ${this.state.errorMessage}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        this.setState({ isCopied: true });
        setTimeout(() => this.setState({ isCopied: false }), 3000);
      }).catch(() => {});
    }
  };

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 my-3 rounded-2xl border border-rose-500/40 bg-rose-950/90 text-rose-100 shadow-xl max-w-lg mx-auto text-center space-y-3 font-sans">
          <div className="flex items-center justify-center gap-2 text-rose-400 font-extrabold text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{this.props.fallbackTitle || 'حدث خطأ — تم إيقاف الطابور'}</span>
          </div>

          <div className="p-2 rounded-xl bg-black/50 font-mono text-[11px] text-rose-300 break-words max-h-24 overflow-y-auto border border-rose-900/40">
            {this.state.errorMessage}
          </div>

          <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة تحميل</span>
            </button>

            <button
              type="button"
              onClick={this.handleCopyError}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              {this.state.isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{this.state.isCopied ? 'تم النسخ' : '📋 نسخ الخطأ'}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
