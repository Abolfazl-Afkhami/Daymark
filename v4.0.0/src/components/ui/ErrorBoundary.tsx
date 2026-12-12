import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen flex items-center justify-center bg-canvas p-6 text-text-main">
          <div className="max-w-md w-full rounded-2xl border border-border-strong bg-surface p-6 shadow-modal space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-status-missed/15 text-status-missed flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold">Something went wrong</h2>
            <p className="text-xs text-text-muted font-mono bg-elevated p-3 rounded-xl break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold hover:bg-accent-hover transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload View</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
