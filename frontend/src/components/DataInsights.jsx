import React from 'react';

const severityRank = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Minor: 1,
  Pass: 0
};

const formatCount = (value) => new Intl.NumberFormat('en-IN').format(
  Number(value || 0)
);

function SummarySection({ title, items, emptyText }) {
  return (
    <section className="mb-5 last:mb-0">
      <h3 className="mb-2.5 text-lg font-semibold text-slate-900">{title}</h3>

      {items.length ? (
        <ul className="space-y-2.5 pl-5 text-sm leading-6 text-slate-700 list-disc">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-6 text-slate-500">{emptyText}</p>
      )}
    </section>
  );
}

const observationText = (check) => {
  const count = formatCount(check.count);

  switch (check.name) {
    case 'Missing Group Assignment':
      return `${count} calls are missing a Group Name, reducing campaign-level reporting accuracy. Add the correct group before the next upload.`;
    case 'Missing Called Number':
      return `${count} calls are missing a Called Number, limiting contact-level analysis. Populate the dialled number before the next upload.`;
    case 'Invalid Called Number':
      return `${count} records contain invalid phone numbers that should be corrected before the next upload.`;
    case 'Missing Agent ID':
      return `${count} calls are missing Agent IDs, preventing accurate agent-level performance analysis.`;
    case 'Missing Disposition':
      return `${count} calls are missing a valid Disposition, reducing the accuracy of connection and outcome reporting.`;
    case 'Missing Sub-Disposition':
      return `${count} calls are missing a valid Sub-Disposition, limiting detailed outcome and campaign analysis.`;
    case 'Invalid Duration Format':
      return `${count} calls contain invalid duration values, which may affect call-time and productivity reporting.`;
    case 'Negative Duration Values':
      return `${count} calls contain negative duration values that should be corrected before the next upload.`;
    case 'Agent Duration Exceeds Total Duration':
      return `${count} calls have Agent Duration greater than Total Duration, reducing confidence in call-time reporting.`;
    case 'Duration / Disposition Mismatch':
      return `${count} calls have a recorded outcome that conflicts with the call duration, indicating possible incorrect call classification.`;
    case 'Missing Call Start Time':
      return `${count} calls are missing a Call Start Time, preventing accurate month, shift, and hour reporting.`;
    case 'Duplicate Call Records':
      return `${count} duplicate call records were detected and should be reviewed before reporting.`;
    case 'Unexpected Placeholder Values':
      return `${count} calls contain placeholder values such as "-", "N/A", or "Unknown", reducing the reliability of business reporting.`;
    default:
      return `${count} calls contain data issues that may affect reporting quality.`;
  }
};

function DataQualityObservations({ checks }) {
  const observations = checks
    .filter((check) => check.isIssue && Number(check.count) > 0)
    .sort((left, right) => (
      severityRank[right.severity] - severityRank[left.severity]
      || Number(right.count) - Number(left.count)
    ))
    .slice(0, 5)
    .map(observationText);

  return (
    <SummarySection
      title="Data Quality Observations"
      items={observations}
      emptyText="No significant data quality issues were detected for the selected dataset."
    />
  );
}

function DataInsights({ summary }) {
  const highlights = summary?.highlights || [];
  const risks = summary?.risks || [];
  const dataQuality = (summary?.dataQuality || []).filter(
    (check) => typeof check === 'object' && check !== null
  );
  const recommendations = summary?.recommendations || [];

  return (
    <div className="sticky top-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-5 text-2xl font-bold text-slate-900">
          Executive Business Summary
        </h2>

        <SummarySection
          title="Executive Highlights"
          items={highlights}
          emptyText="No call activity matches the selected filters."
        />
        <SummarySection
          title="Operational Risks"
          items={risks}
          emptyText="No material operational risks were identified in the selected calls."
        />
        <DataQualityObservations
          checks={dataQuality}
        />
        <SummarySection
          title="Business Recommendations"
          items={recommendations}
          emptyText="No action is recommended from the selected calls."
        />
      </div>
    </div>
  );
}

export default DataInsights;
