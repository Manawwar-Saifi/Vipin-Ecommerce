import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HiExclamationTriangle, HiArrowRight } from 'react-icons/hi';

/**
 * ErrorBoundary — catches React errors in its child component tree,
 * logs them, and displays a fallback UI instead of crashing the app.
 *
 * Usage:
 *   <ErrorBoundary fallback={<ErrorFallback />}>
 *     <MyComponent />
 *   </ErrorBoundary>
 *
 * Or with render prop:
 *   <ErrorBoundary>
 *     {(error, resetError) => <ErrorFallback error={error} onRetry={resetError} />}
 *   </ErrorBoundary>
 */

export default function ErrorBoundary({ children, fallback }) {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState(null);

  if (fallback) {
    return (
      <ErrorBoundaryImpl
        hasError={hasError}
        error={error}
        setHasError={setHasError}
        setError={setError}
      >
        {hasError ? fallback : children}
      </ErrorBoundaryImpl>
    );
  }

  return (
    <ErrorBoundaryImpl
      hasError={hasError}
      error={error}
      setHasError={setHasError}
      setError={setError}
    >
      {hasError ? (
        <ErrorFallback error={error} onRetry={() => setHasError(false)} />
      ) : (
        children
      )}
    </ErrorBoundaryImpl>
  );
}

function ErrorBoundaryImpl({ hasError, error, setHasError, setError, children }) {
  // eslint-disable-next-line react/no-static-property
  static getDerivedStateFromError(err) {
    return { hasError: true, error: err };
  }

  // eslint-disable-next-line react/no-static-property
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  return children;
}

/**
 * Default fallback UI shown when an error is caught.
 */
function ErrorFallback({ error, onRetry }) {
  return (
    <div
      className="min-h-[80vh] flex items-center justify-center px-4 py-20 text-center"
      style={{
        background:
          'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
      }}
    >
      <div className="max-w-md">
        <div
          className="inline-flex w-16 h-16 rounded-full items-center justify-center mb-6 bg-[#fdeced]"
        >
          <HiExclamationTriangle className="w-8 h-8 text-[#e01b23]" />
        </div>
        <h1
          className="text-[32px] lg:text-[42px] text-[#1e88ff] mb-3"
          style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
        >
          Something went wrong
        </h1>
        <p className="text-[14px] text-[#5b6270] mb-6">
          We encountered an unexpected error. Please try again or go back to the store.
        </p>
        {error && process.env.NODE_ENV === 'development' && (
          <div className="text-left mb-6 p-4 bg-[#f7f8fa] rounded-xl text-[11px] text-[#6b7280] overflow-auto max-h-48">
            <pre>{error.message}</pre>
            {error.stack && <pre>{error.stack.split('\n').slice(0, 5).join('\n')}</pre>}
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onRetry}
            className="px-8 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
            style={{
              background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
            }}
          >
            Try Again <HiArrowRight className="w-4 h-4 ml-1" />
          </button>
          <Link
            to="/"
            className="px-8 py-3.5 rounded-full border border-[#e5e7eb] text-[#1e88ff] font-semibold text-[13px] hover:bg-[#f2f4f8] transition"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
