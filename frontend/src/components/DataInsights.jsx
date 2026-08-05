import React from 'react';

function getTopItem(data = []) {
  if (!data.length) return null;
  return [...data].sort((a, b) => Number(b.value || 0) - Number(a.value || 0))[0];
}

function getOutcomeValue(data, name) {
  return data.find(
    (item) => item.name.toLowerCase() === name.toLowerCase()
  )?.value || 0;
}

function DataInsights({ dashboard }) {
  const outcomeMix = dashboard.outcomeMix || [];
  const callsByHour = dashboard.callsByHour || [];
  const connectedByHour = dashboard.connectedByHour || [];
  const callsByShift = dashboard.callsByShift || [];
  const topAgents = dashboard.topAgents || [];
  const topSubDispositions = dashboard.topSubDispositions || [];
  const wastedAttempts = dashboard.wastedAttempts || [];
  const groupDistribution = dashboard.groupDistribution || [];

  const totalCalls = outcomeMix.reduce(
    (sum, item) => sum + Number(item.value || 0),
    0
  );

  const connected = getOutcomeValue(outcomeMix, 'Connected');
  const notConnected = getOutcomeValue(outcomeMix, 'Not Connected');
  const unknown = getOutcomeValue(outcomeMix, 'Blank / Unknown');
  const autosave = getOutcomeValue(outcomeMix, 'Autosave');

  const connectionRate = totalCalls
    ? ((connected / totalCalls) * 100).toFixed(1)
    : 0;

  const peakHour = getTopItem(callsByHour);
  const peakConnectedHour = getTopItem(connectedByHour);
  const bestShift = getTopItem(callsByShift);
  const bestAgent = [...topAgents].sort(
    (a, b) => Number(b.connectedCalls || 0) - Number(a.connectedCalls || 0)
  )[0];

  const topConnectedCategory = getTopItem(topSubDispositions);
  const topWastedCategory = getTopItem(wastedAttempts);
  const topGroup = getTopItem(groupDistribution);

const formatNumber = (num) => {
  const value = Number(num || 0);

  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }

  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }

  return value.toLocaleString();
};

return (
  <div className="sticky top-4">

    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <h2 className="mb-8 text-2xl font-bold text-slate-900">
        Data Insights
      </h2>

      {/* KEY FINDINGS */}
      <div className="mb-8">

        <h3 className="mb-4 text-lg font-semibold text-slate-900">
          Key Findings
        </h3>

        <ul className="space-y-4 pl-5 text-sm leading-7 text-slate-700 list-disc">

          <li>
            <strong>{connectionRate}%</strong> connection rate achieved from{' '}
            <strong>{formatNumber(totalCalls)}</strong> outbound calls.
          </li>

          {peakHour && (
            <li>
              Peak dialing activity occurred at{' '}
              <strong>{peakHour.label}</strong> with{' '}
              <strong>{formatNumber(peakHour.value)}</strong> attempts.
            </li>
          )}

          {peakConnectedHour && (
            <li>
              Highest successful connection volume was recorded at{' '}
              <strong>{peakConnectedHour.label}</strong>.
            </li>
          )}

          {bestShift && (
            <li>
              <strong>{bestShift.name}</strong> delivered the strongest
              outbound performance.
            </li>
          )}

          {bestAgent && (
            <li>
              Agent <strong>{bestAgent.agentId}</strong> generated the
              highest number of successful connections.
            </li>
          )}

          {topConnectedCategory && (
            <li>
              <strong>{topConnectedCategory.name}</strong> was the most
              successful call outcome category.
            </li>
          )}

        </ul>

      </div>

      {/* AREAS TO WATCH */}
      <div className="mb-8">

        <h3 className="mb-4 text-lg font-semibold text-slate-900">
          Areas To Watch
        </h3>

        <ul className="space-y-4 pl-5 text-sm leading-7 text-slate-700 list-disc">

          <li>
            <strong>{formatNumber(notConnected)}</strong> calls did not
            connect and represent the largest improvement opportunity.
          </li>

          {topWastedCategory && (
            <li>
              <strong>{topWastedCategory.name}</strong> generated the
              highest number of wasted attempts.
            </li>
          )}

          {unknown > 0 && (
            <li>
              <strong>{formatNumber(unknown)}</strong> records remain
              classified as Blank / Unknown.
            </li>
          )}

          {autosave > 0 && (
            <li>
              <strong>{formatNumber(autosave)}</strong> autosave records
              were detected and should be reviewed.
            </li>
          )}

          {topGroup && (
            <li>
              <strong>{topGroup.name}</strong> contributes the largest
              share of outbound activity.
            </li>
          )}

        </ul>

      </div>

      {/* RECOMMENDATIONS */}
      <div>

        <h3 className="mb-4 text-lg font-semibold text-slate-900">
          Recommendations
        </h3>

        <ul className="space-y-4 pl-5 text-sm leading-7 text-slate-700 list-disc">

          {peakHour && (
            <li>
              Increase outbound allocation during the{' '}
              <strong>{peakHour.label}</strong> peak activity window.
            </li>
          )}

          {bestAgent && (
            <li>
              Replicate successful call handling practices used by{' '}
              <strong>{bestAgent.agentId}</strong>.
            </li>
          )}

          {topConnectedCategory && (
            <li>
              Standardize workflows associated with{' '}
              <strong>{topConnectedCategory.name}</strong>.
            </li>
          )}

          {topWastedCategory && (
            <li>
              Review call outcomes related to{' '}
              <strong>{topWastedCategory.name}</strong> to reduce wasted
              attempts.
            </li>
          )}

        </ul>

      </div>

    </div>

  </div>
);

}

export default DataInsights;