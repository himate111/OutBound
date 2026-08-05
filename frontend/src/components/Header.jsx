import React, { useRef } from 'react';
import { RefreshCw, Upload } from 'lucide-react';
import { formatDateTime } from '../services/formatters';

function Header({
  lastUpdated,
  refreshing,
  onRefresh,
  importing,
  importProgress,
  onImport
}) {
  const fileInputRef = useRef(null);

  const chooseFile = () => fileInputRef.current?.click();

  const handleFileChange = async (event) => {
    const [file] = event.target.files || [];
    if (file) await onImport(file);
    event.target.value = '';
  };

  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">
          Outbound Call Center Performance Dashboard
        </h1>

       
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose a CSV file to import"
        />

        <button
          type="button"
          onClick={chooseFile}
          disabled={importing || refreshing}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-blue-200 bg-white px-4 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
        >
          <Upload className={`h-4 w-4 ${importing ? 'animate-pulse' : ''}`} aria-hidden="true" />
          {importing ? `Importing ${importProgress}%` : 'Import CSV'}
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing || importing}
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
      </div>
    </header>
  );
}

export default Header;
