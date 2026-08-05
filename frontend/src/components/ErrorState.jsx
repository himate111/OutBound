import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col gap-4 rounded-md border border-red-200 bg-red-50 p-4 text-red-900 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">Dashboard data could not be loaded.</p>
          <p className="mt-1 text-sm text-red-800">{message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-red-700 px-3 text-sm font-semibold text-white transition hover:bg-red-800"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

export default ErrorState;
