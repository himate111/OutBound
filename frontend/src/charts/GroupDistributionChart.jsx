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

function GroupDistributionChart({
  data = [],
  color = '#16a34a',
  limit = 5
}) {

  

  if (!data.length) {
    return <EmptyState />;
  }

  const total = data.reduce(
    (sum, item) => sum + Number(item.value || 0),
    0
  );

 const processedData = data
  .map((item) => {
    const percentage =
      total > 0
        ? (Number(item.value || 0) / total) * 100
        : 0;

    return {
      ...item,
      percentage,
      displayPercentage:
        percentage < 3
          ? 3
          : percentage
    };
  })
  .sort((a, b) => b.percentage - a.percentage)
  .slice(0, limit);

  console.log("PROCESSED DATA", processedData);

  if (!processedData.length) {
    return <EmptyState />;
  }

  return (
    <div className="h-[250px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={processedData}
          margin={{
            top: 20,
            right: 20,
            left: 20,
            bottom: 15
          }}
          barCategoryGap={limit === 5 ? '32%' : '18%'}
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

              return (
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize={limit === 3 ? 11 : 9}
                >
                  {words.map((word, index) => (
                    <tspan
                      key={index}
                      x={x}
                      dy={index === 0 ? 0 : 10}
                    >
                      {word}
                    </tspan>
                  ))}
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
            dataKey="displayPercentage"
            fill={color}
            radius={[8, 8, 0, 0]}
            barSize={limit === 5 ? 38 : 40}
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

export default GroupDistributionChart;