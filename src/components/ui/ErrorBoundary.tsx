import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './StateViews';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackDescription?: string;
  retryLabel?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught an error:', error, info.componentStack);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center py-12 px-4">
          <ErrorState
            title={this.props.fallbackTitle || 'Something went wrong'}
            description={this.props.fallbackDescription || 'An unexpected error occurred while rendering this view.'}
            onRetry={this.handleRetry}
            retryLabel={this.props.retryLabel || 'Reload'}
            details={
              this.state.errorMessage ? (
                <pre className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/50 border border-rose-100 dark:border-rose-900/60 text-xs font-mono text-rose-800 dark:text-rose-300 whitespace-pre-wrap break-all">
                  {this.state.errorMessage}
                </pre>
              ) : undefined
            }
          />
        </div>
      );
    }

    return this.props.children;
  }
}
