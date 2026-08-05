import React, { useEffect, useState } from 'react';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

import EmptyState from '../components/EmptyState';
import { formatNumber } from '../services/formatters';

const COLORS = [
  '#16a34a',
  '#4f81bd',
  '#f59e0b',
  '#8b5cf6'
];

function CustomYearTooltip({
  active,
  payload
}) {

  if (!active || !payload?.length) {
    return null;
  }

  const row = payload[0].payload;

  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 shadow-lg text-sm">

      <p className="font-semibold text-slate-800">
        {row.label}
      </p>

      <p>
        Total calls:
        {' '}
        {formatNumber(row.totalCalls)}
      </p>

      <p>
        Connected calls:
        {' '}
        {formatNumber(row.connectedCalls)}
      </p>

      <p>
        Share:
        {' '}
        {row.percentage.toFixed(2)}%
      </p>

    </div>
  );
}

function CustomMonthTooltip({
  active,
  payload
}) {

  if (!active || !payload?.length) {
    return null;
  }

  const row = payload[0].payload;

  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 shadow-lg text-sm">

      <p className="font-semibold text-slate-800">
        {row.label}
      </p>

      <p>
        Total calls:
        {' '}
        {formatNumber(row.totalCalls)}
      </p>

      <p>
        Connected:
        {' '}
        {row.connected.toFixed(1)}%
      </p>

      <p>
        Not Connected:
        {' '}
        {row.notConnected.toFixed(1)}%
      </p>

      <p>
        Others:
        {' '}
        {row.others.toFixed(1)}%
      </p>

    </div>
  );
}

function TimeBarChart({
  mode = 'month',
  filters,
  kpis
}) {

  const [monthData, setMonthData] =
    useState([]);

    const [yearData, setYearData] =
  useState([]);


  
  useEffect(() => {

    console.log('filters:', filters);

  const query = new URLSearchParams();

(filters?.year || []).forEach(value =>
  query.append('year', value)
);

(filters?.month || []).forEach(value =>
  query.append('month', value)
);

(filters?.groupName || []).forEach(value =>
  query.append('groupName', value)
);

(filters?.disposition || []).forEach(value =>
  query.append('disposition', value)
);

(filters?.subDisposition || []).forEach(value =>
  query.append('subDisposition', value)
);

  console.log('query:', query.toString());

  fetch(
  `/api/dashboard/calls-by-month?${query}`
)

    .then((res) => res.json())

    .then((response) => {

      const rows =
        response.data || response;

      const formatted = rows.map((item) => ({

  label: item.month,
  year: item.year,

  totalCalls:
    Number(item.totalCalls || 0),

  connected:
    Number(item.connected || 0),

  notConnected:
    Number(item.nonConnected || 0),

  others:
    Number(item.others || 0)

}));

      const monthOrder = {
        Jan: 1,
        Feb: 2,
        Mar: 3,
        Apr: 4,
        May: 5,
        Jun: 6,
        Jul: 7,
        Aug: 8,
        Sep: 9,
        Oct: 10,
        Nov: 11,
        Dec: 12
      };

      formatted.sort((a, b) => {

        if (a.year !== b.year) {
          return a.year - b.year;
        }

        return (
          monthOrder[a.label] -
          monthOrder[b.label]
        );

      });

      console.log('API RESPONSE', response);
console.log('ROWS', rows);
console.log('FORMATTED', formatted);

setMonthData(formatted);

console.log('MONTH DATA:', JSON.stringify(formatted, null, 2));

    })

    .catch((error) => {

      console.error(
        'Month chart API error:',
        error
      );

    });

}, [filters]);


  useEffect(() => {

  fetch(
  '/api/dashboard/calls-by-year'
)

    .then((res) => res.json())

    .then((response) => {

      setYearData(
        response.data || []
      );

    })

    .catch((error) => {

      console.error(
        'Year chart API error:',
        error
      );

    });

}, []);
  // YEAR DONUT DATA
  

  // YEAR CHART
if (mode === 'year') {

  // Specific year selected
  if (
  filters?.year?.length > 0
) {

   const connected =
  Number(kpis?.connectedCalls || 0);

const notConnected =
  Number(kpis?.notConnected || 0);

const total =
  Number(kpis?.totalCalls || 0);

const others =
  Math.max(
    total - connected - notConnected,
    0
  );



 const donutData = [
  {
    label: 'Connected',
    value: connected,
    percentage:
      total > 0
        ? (connected / total) * 100
        : 0
  },
  {
    label: 'Not Connected',
    value: notConnected,
    percentage:
      total > 0
        ? (notConnected / total) * 100
        : 0
  },
  {
    label: 'Others',
    value: others,
    percentage:
      total > 0
        ? (others / total) * 100
        : 0
  }
].filter(item => item.value > 0);

    return (
      <div className="h-[240px]">
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <PieChart>
           <Pie
  data={donutData}
  dataKey="value"
  nameKey="label"
  cx="50%"
  cy="50%"
  innerRadius={55}
  outerRadius={85}
  paddingAngle={4}

  label={({ cx, cy, midAngle, outerRadius, percentage, index }) => {

 const RADIAN = Math.PI / 180;

let radius = outerRadius + 25;

if (index === 0) {
  radius = outerRadius + 35;
}

if (index === 1) {
  radius = outerRadius + 20;
}

if (index === 2) {
  radius = outerRadius + 45;
}

let x =
  cx +
  radius *
  Math.cos(-midAngle * RADIAN);

let y =
  cy +
  radius *
  Math.sin(-midAngle * RADIAN);

if (index === 0) {
  x += 15;
  y += 12;
}

if (index === 1) {
  x -= 15;
  y -= 12;
}

if (index === 2) {
  y -= 25;
}

  return (
  <text
    x={x}
    y={y}
    fill={
      index === 0
        ? '#16a34a'
        : index === 1
        ? '#94a3b8'
        : '#3b82f6'
    }
    textAnchor={
      x > cx ? 'start' : 'end'
    }
    dominantBaseline="central"
    fontSize={13}
    fontWeight={500}
  >
    {`${donutData[index].label} (${percentage.toFixed(1)}%)`}
  </text>
);
}}

>
  
{donutData.map((entry, index) => (
  <Cell
    key={entry.label}
    fill={
      index === 0
        ? '#16a34a'
        : index === 1
        ? '#94a3b8'
        : '#3b82f6'
    }
  />
))}

</Pie>

            <Tooltip
              content={<CustomYearTooltip />}
            />

          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ALL YEARS
  // ALL YEARS
const totalYearCalls =
  yearData.reduce(
    (sum, item) =>
      sum +
      Number(item.totalCalls || 0),
    0
  );

const donutData =
  yearData.map((item) => ({
    label: String(item.year),
    value:
      Number(item.totalCalls || 0),
    totalCalls:
      Number(item.totalCalls || 0),
    connectedCalls: 0,
    percentage:
      totalYearCalls > 0
        ? (
            Number(item.totalCalls || 0) /
            totalYearCalls
          ) * 100
        : 0
  }));




  return (
    <div className="h-[240px]">
      <ResponsiveContainer
        width="100%"
        height="100%"
      >
        <PieChart>
         <Pie

  data={donutData}
  dataKey="value"
  nameKey="label"
  cx="50%"
  cy="50%"
  innerRadius={50}
  outerRadius={75}
  paddingAngle={4}

           label={({ cx, cy, midAngle, outerRadius, percentage, index }) => {

const RADIAN = Math.PI / 180;

let radius = outerRadius + 25;

if (index === 0) {
  radius = outerRadius + 35;
}

if (index === 1) {
  radius = outerRadius + 20;
}

let x =
  cx +
  radius *
  Math.cos(-midAngle * RADIAN);

let y =
  cy +
  radius *
  Math.sin(-midAngle * RADIAN);

if (index === 0) {
  x += 15;
  y += 12;
}

if (index === 1) {
  x -= 15;
  y -= 12;
}

  return (
    <text
      x={x}
      y={y}
     
      fill={
  index === 0
    ? '#16a34a'
    : index === 1
    ? '#4f81bd'
    : '#94a3b8'
}
      textAnchor={
        x > cx ? 'start' : 'end'
      }
      dominantBaseline="central"
      fontSize={14}
      fontWeight={500}
    >
      {`${percentage.toFixed(1)}%`}
    </text>
  );
}}
          >
            {donutData.map(
              (entry, index) => (
                <Cell
                  key={entry.label}
                  fill={
                    COLORS[
                      index % COLORS.length
                    ]
                  }
                />
              )
            )}
          </Pie>

          <Tooltip
            content={
              <CustomYearTooltip />
            }
          />

          <Legend
            verticalAlign="bottom"
            align="center"
            iconType="rect"
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

  // EMPTY STATE
  if (!monthData.length) {
    return <EmptyState />;
  }

  console.log(
  'RENDER monthData',
  monthData
);

  // MONTH STACKED BAR
  return (

    <div className="h-[240px]">

      <ResponsiveContainer
        width="100%"
        height="100%"
      >



        <BarChart
          data={monthData}
          margin={{
            top: 10,
            right: 10,
            left: 10,
            bottom: 10
          }}
          barCategoryGap="30%"
        >

          <CartesianGrid
            stroke="#dbeafe"
            strokeDasharray="4 4"
            vertical={false}
          />

          <XAxis
            dataKey="label"
            interval={0}
            tick={{
              fill: '#475569',
              fontSize: 12
            }}
            tickLine={false}
            axisLine={{
              stroke: '#cbd5e1'
            }}
          />

          <YAxis
            hide
            domain={[0, 100]}
          />

          <Tooltip
            content={
              <CustomMonthTooltip />
            }
          />

         <Legend
            verticalAlign="bottom"
            align="center"
            iconType="rect"
            wrapperStyle={{
              fontSize: '15px',
              paddingTop: '8px'
            }}
          />


          {/* CONNECTED */}
          <Bar
          name="Connected"
            dataKey="connected"
            stackId="month"
            fill="#16a34a"
            radius={[0, 0, 0, 0]}
            barSize={28}
          >

            <LabelList
              dataKey="connected"
              position="center"
              formatter={(value) =>
                `${Number(value)
                  .toFixed(1)}%`
              }
              style={{
                fill: '#ffffff',
                fontSize: 10,
                fontWeight: 600
              }}
            />

          </Bar>

          <Bar
  name="Others"
  dataKey="others"
  stackId="month"
  fill="#3b82f6"
>
  <LabelList
    dataKey="others"
    position="center"
    formatter={(value) =>
      value > 0
        ? `${Number(value).toFixed(1)}%`
        : ''
    }
    style={{
      fill: '#ffffff',
      fontSize: 10,
      fontWeight: 600
    }}
  />
</Bar>

          {/* NOT CONNECTED */}
        <Bar
  name="Not Connected"
  dataKey="notConnected"
  stackId="month"
  fill="#94a3b8"
>
  <LabelList
    dataKey="notConnected"
    position="center"
    formatter={(value) =>
      value > 0
        ? `${Number(value).toFixed(1)}%`
        : ''
    }
    style={{
      fill: '#ffffff',
      fontSize: 10,
      fontWeight: 600
    }}
  />
</Bar>

         

        </BarChart>

      </ResponsiveContainer>

    </div>
  );
}

export default TimeBarChart;