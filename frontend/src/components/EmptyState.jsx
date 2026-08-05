import React from 'react';
function EmptyState({ label = 'No data available' }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50 text-sm font-medium text-slate-500">
      {label}
    </div>
  );
}

export default EmptyState;
