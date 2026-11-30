import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { AlertIcon, LeafMark } from './Icon'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Leaf encountered an unexpected error.', error, info.componentStack)
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children

    const arabic = document.documentElement.lang === 'ar'
    return (
      <div className="flex h-full items-center justify-center bg-paper px-6">
        <div className="panel w-full max-w-lg p-6">
          <div className="flex items-start gap-3">
            <AlertIcon size={20} className="mt-0.5 shrink-0 text-danger" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <LeafMark size={17} className="text-ink" />
                <span className="text-[0.92rem] font-semibold tracking-[-0.02em]">Leaf</span>
              </div>
              <h1 className="mt-3 text-[1rem] font-semibold tracking-[-0.015em]">
                {arabic ? 'حدث خطأ غير متوقع.' : 'Something went wrong.'}
              </h1>
              <p className="mt-2 break-words text-[0.8rem] leading-relaxed text-muted">
                {error.message ||
                  (arabic
                    ? 'تعذّر عرض مساحة العمل.'
                    : 'The workspace could not be displayed.')}
              </p>
              <p className="mt-2 text-[0.72rem] leading-relaxed text-muted">
                {arabic
                  ? 'بياناتك محفوظة محليًا. أعد تحميل التطبيق للمتابعة.'
                  : 'Your data is stored locally. Reload the application to continue.'}
              </p>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              {arabic ? 'إعادة التحميل' : 'Reload'}
            </button>
          </div>
        </div>
      </div>
    )
  }
}
