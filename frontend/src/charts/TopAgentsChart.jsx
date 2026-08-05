import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList
} from 'recharts';

import EmptyState from '../components/EmptyState';
import {
  formatNumber,
  formatPercent
} from '../services/formatters';

function TopAgentsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const row = payload[0]?.payload || {};

  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 text-sm shadow-lg">
      <p className="font-semibold text-slate-800">{label}</p>
      <p>Total calls: {formatNumber(row.totalCalls)}</p>
      <p>Connected calls: {formatNumber(row.connectedCalls)}</p>
      <p>Connect rate: {formatPercent(row.connectRate)}</p>
    </div>
  );
}

function AgentBarChart({ title, data }) {
  return (
    <div className="h-full">
      <h3 className="mb-1 text-sm font-semibold text-slate-800 text-center">
        {title}
      </h3>

      <ResponsiveContainer width="100%" height="95%">
        <BarChart
          data={data}
          margin={{
            top: 50,
            right: 10,
            left: 10,
            bottom: 0
          }}
          barGap={0}
        >
          <CartesianGrid
            stroke="#e2e8f0"
            strokeDasharray="4 4"
            vertical={false}
          />

          <XAxis
            dataKey="agentId"
            tick={{
              fill: '#475569',
              fontSize: 12
            }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
          />

          <YAxis hide />

          <Tooltip content={<TopAgentsTooltip />} />

          <Legend
  wrapperStyle={{
    fontSize: 10,
    paddingTop: 0
  }}
/>

          <Bar
            dataKey="totalCalls"
            name="Total calls"
            fill="#4f81bd"
            radius={[6, 6, 0, 0]}
            barSize={40}
          >
            <LabelList
              dataKey="totalCalls"
              position="top"
              formatter={(value) => formatNumber(value)}
              style={{
                fill: '#111827',
                fontSize: 11,
                fontWeight: 600
              }}
            />
          </Bar>

          <Bar
            dataKey="connectedCalls"
            name="Connected"
            fill="#16a34a"
            radius={[6, 6, 0, 0]}
            barSize={40}
          >
            <LabelList
              dataKey="connectedCalls"
              position="top"
              formatter={(value) => formatNumber(value)}
              style={{
                fill: '#111827',
                fontSize: 11,
                fontWeight: 600
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function TopAgentsChart({ data = [] }) {
  const hasData = data.some(
    (item) => Number(item.totalCalls || 0) > 0
  );

  if (!hasData) {
    return <EmptyState />;
  }

  const sortedData = [...data].sort(
    (a, b) => Number(b.totalCalls) - Number(a.totalCalls)
  );

  const topFive = sortedData.slice(0, 5);
  const bottomFive = sortedData.slice(-5);

  return (
    <div className="h-[220px]">
      <h3 className="mb-1 text-base font-semibold text-slate-800 text-center">
        Agent Performance
      </h3>

      <div className="grid h-[200px] grid-cols-2 gap-4 divide-x divide-slate-200">
        <div className="pr-4">
          <AgentBarChart
            title="Top 5 Agents"
            data={topFive}
          />
        </div>

        <div className="pl-4">
          <AgentBarChart
            title="Bottom 5 Agents"
            data={bottomFive}
          />
        </div>
      </div>
    </div>
  );
}

export default TopAgentsChart;