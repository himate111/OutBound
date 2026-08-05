import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList
} from 'recharts';

import EmptyState from '../components/EmptyState';

function ShiftBarChart({ data = [] }) {
  const hasData = data.some(
    (item) => Number(item.value || 0) > 0
  );

  if (!hasData) {
    return <EmptyState />;
  }

  const totalCalls = data.reduce(
    (sum, item) => sum + Number(item.value || 0),
    0
  );

  const percentageData = data.map((item) => ({
    ...item,
    percentage: totalCalls
      ? (Number(item.value) / totalCalls) * 100
      : 0
  }));

  return (
    <div className="h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={percentageData}
          margin={{
            top: 20,
            right: 20,
            bottom: 15,
            left: 20
          }}
          barCategoryGap="25%"
        >
          <CartesianGrid
            stroke="#e2e8f0"
            strokeDasharray="4 4"
            vertical={false}
          />

          <XAxis
  dataKey="name"
  tick={{
    fill: '#64748b',
    fontSize: 11
  }}
  tickLine={false}
  axisLine={{ stroke: '#cbd5e1' }}
  tickMargin={1}
  height={30}
/>

          <YAxis hide />

          <Tooltip
            formatter={(value, name, props) => [
              `${props.payload.percentage.toFixed(2)}%`,
              'Shift Share'
            ]}
          />

          <Bar
            dataKey="percentage"
            fill="#4f81bd"
            radius={[8, 8, 0, 0]}
            barSize={40}
          >
            <LabelList
              dataKey="percentage"
              position="top"
              formatter={(value) =>
                `${value.toFixed(2)}%`
              }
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

export default ShiftBarChart;