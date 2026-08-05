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

function OutcomeDonut({ data = [] }) {
  const filteredData = data.filter(
    (item) =>
      item.name !== 'Call Back' &&
      Number(item.value || 0) > 0
  );

  const total = filteredData.reduce(
    (sum, item) => sum + Number(item.value || 0),
    0
  );

  const percentageData = filteredData.map((item) => ({
    ...item,
    percentage: total
      ? ((Number(item.value) / total) * 100)
      : 0
  }));

  if (!percentageData.length) {
    return <EmptyState />;
  }

  return (
    <div className="h-[250px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={percentageData}
          margin={{
            top: 20,
            right: 20,
            left: 20,
            bottom: 15
          }}
          barCategoryGap={35}
        >
          <CartesianGrid
            stroke="#e2e8f0"
            strokeDasharray="4 4"
            vertical={false}
          />

          <XAxis
            dataKey="name"
            interval={0}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            height={30}
            tick={({ x, y, payload }) => {
              const text = payload.value || '';
              const words = text.split(' ');

              let line1 = '';
              let line2 = '';

              if (words.length > 2) {
                const midpoint = Math.ceil(words.length / 2);
                line1 = words.slice(0, midpoint).join(' ');
                line2 = words.slice(midpoint).join(' ');
              } else if (text.length > 14) {
                line1 = text.slice(0, 14);
                line2 = text.slice(14);
              } else {
                line1 = text;
              }

              return (
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="10"
                >
                  <tspan x={x} dy="0">
                    {line1}
                  </tspan>
                  {line2 && (
                    <tspan x={x} dy="10">
                      {line2}
                    </tspan>
                  )}
                </text>
              );
            }}
          />

          <YAxis hide />

          <Tooltip
            formatter={(value) => [
              `${Number(value).toFixed(2)}%`,
              'Percentage'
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
                `${Number(value).toFixed(2)}%`
              }
              style={{
                fill: '#111827',
                fontSize: 13,
                fontWeight: 600
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default OutcomeDonut;