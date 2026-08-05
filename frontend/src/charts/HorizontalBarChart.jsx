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

function HorizontalBarChart({
  data = [],
  color = '#2563eb',
  valueLabel = 'Calls'
}) {
  if (!data.length) {
    return <EmptyState />;
  }

  const total = data.reduce(
    (sum, item) => sum + Number(item.value || 0),
    0
  );

  let processedData = data
    .map((item) => ({
      ...item,
      percentage:
        total > 0
          ? (Number(item.value || 0) / total) * 100
          : 0
    }))
    .filter((item) => item.percentage > 0)
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 5);

  if (!processedData.length) {
    return <EmptyState />;
  }

  return (
    <div className="h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={processedData}
          margin={{
          top: 20,
          right: 20,
          left: 20,
          bottom: 15
        }}
          barCategoryGap="20%"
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
            height={35}
           
            tick={({ x, y, payload }) => {
  const words = String(payload.value || '').split(' ');

  const lines = [];

  for (let i = 0; i < words.length; i += 2) {
    lines.push(
      words.slice(i, i + 2).join(' ')
    );
  }

  return (
    <text
      x={x}
      y={y + 5}
      textAnchor="middle"
      fill="#475569"
      fontSize="10"
    >
      {lines.map((line, index) => (
        <tspan
          key={index}
          x={x}
          dy={index === 0 ? 0 : 10}
        >
          {line}
        </tspan>
      ))}
    </text>
  );
}}

          />

          <YAxis hide />

          <Tooltip
            formatter={(value, name, props) => [
              `${props.payload.percentage.toFixed(2)}%`,
              'Percentage'
            ]}
          />

          <Bar
            dataKey="percentage"
            fill={color}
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
                fontSize: 12,
                fontWeight: 600
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default HorizontalBarChart;