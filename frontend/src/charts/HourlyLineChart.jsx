import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList
} from 'recharts';

import EmptyState from '../components/EmptyState';
import { formatNumber } from '../services/formatters';

function HourlyLineChart({
  data = [],
  color = '#4f81bd',
  label = 'Calls',
  fontSize = 8,
   month
}) {

const visibleData = data
  .filter((item) => {
    const hour = Number(item.hour);

    return hour >= 7 && hour <= 15;
  })
  .map((item) => ({
    ...item,
    value: Number(item.value)
  }));

const total = visibleData.reduce(
  (sum, item) => sum + item.value,
  0
);

const cleanedData = visibleData.map((item) => ({
  ...item,
  percentage:
    total > 0
      ? ((item.value / total) * 100)
      : 0
}));

  if (!cleanedData.length) {
    return <EmptyState />;
  }

const renderLabel = (props) => {
  if (!props || !props.value) return null;

const {
  x,
  y,
  value,
  index
} = props;

const percentage =
  cleanedData[index]?.percentage || 0;

const currentPercentage = percentage;

const previousPercentage =
  index > 0
    ? cleanedData[index - 1]?.percentage || 0
    : 0;

const nextPercentage =
  index < cleanedData.length - 1
    ? cleanedData[index + 1]?.percentage || 0
    : 0;

const prevDiff = Math.abs(
  currentPercentage - previousPercentage
);

const nextDiff = Math.abs(
  currentPercentage - nextPercentage
);

let dynamicOffset = -12;

if (prevDiff <= 1.5 || nextDiff <= 1.5) {

  const collisionLevel =
    (prevDiff <= 1.5 ? 1 : 0) +
    (nextDiff <= 1.5 ? 1 : 0);

  if (collisionLevel === 1) {
    dynamicOffset =
      index % 2 === 0
        ? -28
        : -14;
  }

  if (collisionLevel === 2) {
    dynamicOffset =
      index % 3 === 0
        ? -42
        : index % 3 === 1
        ? -26
        : -12;
  }
}
  return (
    <text

    x={x}
     
    y={Math.max(y + dynamicOffset, 20)}
       
     textAnchor="middle"

      fill="#111827"
      fontSize={fontSize}
      fontWeight="500"
    >
      {formatNumber(value)} ({percentage.toFixed(1)}%)
    </text>
  );
};

  const renderDot = ({ cx, cy, value }) => {
    if (!value) return null;

    return (
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
      />
    );
  };

 const formatHour = (label) => {
  if (!label) return '';

  const hour = String(label)
    .replace(':00', '')
    .replace(/^0/, '');

  return `${hour}h`;
};

  return (
    <div className="h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={cleanedData}
margin={{
  top: 70,
  right: 40,
  bottom: 20,
  left: 35
}}
        >
          <CartesianGrid
            stroke="#dbeafe"
            strokeDasharray="4 4"
            vertical={false}
          />

          <XAxis
            dataKey="label"
            interval={0}
            tickFormatter={(value) =>
              String(value)
                .replace(':00', '')
                .replace(/^0/, '')
            }
            tick={{
              fill: '#64748b',
              fontSize: 13
            }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            tickMargin={4}
            padding={{ left: 0, right: 0 }}
            label={{
  value: 'Hours',
  position: 'bottom',
  offset: 0,
  style: {
    fill: '#475569',
    fontSize: 13,
    fontWeight: 600
  }
}}
          />

          <YAxis hide />

          <Tooltip
            formatter={(value, name, props) => [
              `${formatNumber(value)} (${props.payload.percentage.toFixed(1)}%)`,
              label
            ]}
            labelFormatter={(value) => `Hour ${formatHour(value)}`}
          />

          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={3}
            dot={renderDot}
            activeDot={{
              r: 9,
              fill: color,
              stroke: '#ffffff',
              strokeWidth: 2
            }}
          >
            <LabelList content={renderLabel} />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default HourlyLineChart;