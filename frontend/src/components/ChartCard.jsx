import React from 'react';

function ChartCard({
  title,
  subtitle,
  children,
  className = '',
  loading = false
}) {
  return (
    <section
      className={`rounded-md border border-slate-200 bg-panel p-3 shadow-dashboard ${className}`}
    >
      <div className="mb-2 flex min-h-0 flex-col justify-center">
        <h2 className="text-sm font-semibold text-ink">
          {title}
        </h2>

        {subtitle ? (
          <p className="mt-0.5 text-xs text-slate-500">
            {subtitle}
          </p>
        ) : null}
      </div>

      {loading ? (
        <div className="h-[250px] animate-pulse rounded-md bg-slate-100" />
      ) : (
        children
      )}
    </section>
  );
}

export default ChartCard;