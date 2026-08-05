import React from 'react';
import { RefreshCw } from 'lucide-react';
import { formatDateTime } from '../services/formatters';

function Header({
  lastUpdated,
  refreshing,
  onRefresh
}) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">
          Outbound Call Center Performance Dashboard
        </h1>

       
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-300"
      >
        <RefreshCw
          className={`h-4 w-4 ${
            refreshing ? 'animate-spin' : ''
          }`}
          aria-hidden="true"
        />

        Refresh
      </button>
    </header>
  );
}

export default Header;