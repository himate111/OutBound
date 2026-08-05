import React from 'react';
const accentStyles = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-100',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  red: 'bg-rose-50 text-rose-700 ring-rose-100',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
  cyan: 'bg-cyan-50 text-cyan-700 ring-cyan-100'
};

function KpiCard({ title, value, caption, icon: Icon, accent = 'blue', loading = false }) {
  if (loading) {
    return (
      <article className="rounded-md border border-slate-200 bg-panel p-4 shadow-dashboard">
        <div className="flex animate-pulse items-start justify-between gap-4">
          <div className="w-full">
            <div className="h-3 w-28 rounded bg-slate-100" />
            <div className="mt-4 h-8 w-36 rounded bg-slate-100" />
            <div className="mt-4 h-3 w-24 rounded bg-slate-100" />
          </div>
          <div className="h-11 w-11 shrink-0 rounded-md bg-slate-100" />
        </div>
      </article>
    );
  }

  return (
   <article className="rounded-md border border-slate-200 bg-panel p-3 shadow-dashboard">
  <div className="flex items-start justify-between gap-2">

    <div className="min-w-0">

      <p className="text-xs font-medium text-slate-500">
        {title}
      </p>

      <p className="mt-1 truncate text-xl font-bold text-ink">
        {value}
      </p>

      {caption ? (
        <p className="mt-1 text-[11px] text-slate-400">
          {caption}
        </p>
      ) : null}

    </div>

    {Icon ? (
      <div
        className={`rounded-md p-2 ring-1 ${
          accentStyles[accent] ||
          accentStyles.blue
        }`}
      >
        <Icon
          className="h-4 w-4"
          aria-hidden="true"
        />
      </div>
    ) : null}

  </div>
</article>
  );
}

export default KpiCard;
