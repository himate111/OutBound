const pool = require('../db/connection');
const {
  appendCondition,
  buildWhereClause,
  durationSecondsExpression,
  getFilters
} = require('../utils/queryBuilder');

const OUTCOME_ORDER = ['Connected', 'Not Connected', 'Autosave', 'Call Back', 'Blank / Unknown'];
const SHIFT_ORDER = ['Morning Shift', 'Evening Shift', 'Night Shift'];
const FUTURE_READY_MONTHS = [];

const toNumber = (value) => Number(value || 0);

const formatSeconds = (value) => {
  const totalSeconds = Math.round(Number(value || 0));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
};

const mergeOrderedSeries = (rows, order) => {
  const lookup = new Map(rows.map((row) => [row.name, toNumber(row.value)]));
  return order.map((name) => ({
    name,
    value: lookup.get(name) || 0
  }));
};

const fillHourlySeries = (rows) => {
  const lookup = new Map(rows.map((row) => [Number(row.hour), toNumber(row.value)]));

  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    value: lookup.get(hour) || 0
  }));
};

const normalizeName = (value, fallback = 'Blank / Unknown') => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return fallback;
  }

  return String(value).trim();
};

const getLimit = (value, fallback = 10, max = 25) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 1) {
    return fallback;
  }

  return Math.min(Math.floor(numeric), max);
};

const getKpis = async (req, res) => {

  const filters = getFilters(req.query);

  console.log('REQ QUERY:', req.query);
console.log('FILTERS:', filters);

  const filteredFilter =
    buildWhereClause(filters);

  const avgTotalDuration =
    durationSecondsExpression('total_durn');

  const avgTalkDuration =
    durationSecondsExpression('agent_durn');


const [filteredRows] = await pool.execute(
  `
  SELECT

    COUNT(*) AS filteredCalls,

    COUNT(
      CASE
        WHEN TRIM(disposition) = 'Connected'
        THEN 1
      END
    ) AS connectedCalls,

    COUNT(
      CASE
        WHEN TRIM(disposition) = 'Not Connected'
        THEN 1
      END
    ) AS notConnected,

    AVG(${avgTotalDuration})
      AS avgTotalDurationSeconds,

    AVG(${avgTalkDuration})
      AS avgTalkTimeSeconds

  FROM cdr_calls

  ${filteredFilter.where}
  `,
  filteredFilter.params
);

  

const result =
  filteredRows[0] || {};

const totalCalls =
  toNumber(result.filteredCalls);

  const connectedCalls =
    toNumber(result.connectedCalls);

  const notConnected =
    toNumber(result.notConnected);

    const otherCalls =
  totalCalls -
  connectedCalls -
  notConnected;

const notConnectedPercent =
  totalCalls
    ? Number(
        (
          (notConnected / totalCalls) * 100
        ).toFixed(2)
      )
    : 0;

const otherPercent =
  totalCalls
    ? Number(
        (
          (otherCalls / totalCalls) * 100
        ).toFixed(2)
      )
    : 0;

  const avgTotalDurationSeconds =
    toNumber(result.avgTotalDurationSeconds);

  const avgTalkTimeSeconds =
    toNumber(result.avgTalkTimeSeconds);

  res.json({
  data: {
    totalCalls,

    connectedCalls,

    connectionRate:
      totalCalls
        ? Number(
            (
              (connectedCalls / totalCalls) * 100
            ).toFixed(2)
          )
        : 0,

    notConnected,

    notConnectedPercent,

    otherCalls,

    otherPercent,

    avgTotalDuration:
      formatSeconds(avgTotalDurationSeconds),

    avgTotalDurationSeconds,

    avgTalkTime:
      formatSeconds(avgTalkTimeSeconds),

    avgTalkTimeSeconds
  }
});

};

const getOutcomeMix = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters);

  const [rows] = await pool.execute(
    `
      SELECT outcome AS name, COUNT(*) AS value
      FROM (
        SELECT
          CASE
            WHEN disposition = 'Connected' THEN 'Connected'
            WHEN disposition = 'Not Connected' THEN 'Not Connected'
            WHEN LOWER(TRIM(disposition)) IN ('autosave', 'auto save') THEN 'Autosave'
            WHEN LOWER(REPLACE(TRIM(disposition), ' ', '')) IN ('callback', 'call-back') THEN 'Call Back'
            ELSE 'Blank / Unknown'
          END AS outcome
        FROM cdr_calls
        ${where}
      ) AS outcome_data
      GROUP BY outcome
    `,
    params
  );

  console.log('ROWS:', rows);

  res.json({ data: mergeOrderedSeries(rows, OUTCOME_ORDER) });
};

const getCallsByHour = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters);
  const safeWhere = appendCondition(where, 'call_time IS NOT NULL');

  const [rows] = await pool.execute(
    `
      SELECT HOUR(call_time) AS hour, COUNT(*) AS value
      FROM cdr_calls
      ${safeWhere}
      GROUP BY HOUR(call_time)
      ORDER BY hour
    `,
    params
  );

  res.json({ data: fillHourlySeries(rows) });
};

const getConnectedByHour = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters, { forcedDisposition: 'Connected' });
  const safeWhere = appendCondition(where, 'call_time IS NOT NULL');

  const [rows] = await pool.execute(
    `
      SELECT HOUR(call_time) AS hour, COUNT(*) AS value
      FROM cdr_calls
      ${safeWhere}
      GROUP BY HOUR(call_time)
      ORDER BY hour
    `,
    params
  );

  res.json({ data: fillHourlySeries(rows) });
};

const getCallsByShift = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters);
  const safeWhere = appendCondition(where, 'call_time IS NOT NULL');

  const [rows] = await pool.execute(
    `
      SELECT shiftName AS name, COUNT(*) AS value
      FROM (
        SELECT
          CASE
            WHEN HOUR(call_time) >= 7 AND HOUR(call_time) < 15 THEN 'Morning Shift'
            WHEN HOUR(call_time) >= 15 AND HOUR(call_time) < 23 THEN 'Evening Shift'
            ELSE 'Night Shift'
          END AS shiftName
        FROM cdr_calls
        ${safeWhere}
      ) AS shift_data
      GROUP BY shiftName
      ORDER BY FIELD(shiftName, 'Morning Shift', 'Evening Shift', 'Night Shift')
    `,
    params
  );

  res.json({ data: mergeOrderedSeries(rows, SHIFT_ORDER) });
};

const getTopAgents = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters);
  const limit = getLimit(req.query.limit, 10, 25);

  const [rows] = await pool.execute(
    `
      SELECT
        COALESCE(NULLIF(TRIM(agent_id), ''), 'Unassigned') AS agentId,
        COUNT(*) AS totalCalls,
        COALESCE(SUM(CASE WHEN disposition = 'Connected' THEN 1 ELSE 0 END), 0) AS connectedCalls,
        ROUND(
          COALESCE(SUM(CASE WHEN disposition = 'Connected' THEN 1 ELSE 0 END), 0) * 100 / NULLIF(COUNT(*), 0),
          2
        ) AS connectRate
      FROM cdr_calls
      ${where}
      GROUP BY COALESCE(NULLIF(TRIM(agent_id), ''), 'Unassigned')
      ORDER BY totalCalls DESC
      LIMIT ${limit}
    `,
    params
  );

  res.json({
    data: rows.map((row) => ({
      agentId: normalizeName(row.agentId, 'Unassigned'),
      totalCalls: toNumber(row.totalCalls),
      connectedCalls: toNumber(row.connectedCalls),
      connectRate: toNumber(row.connectRate)
    }))
  });
};

const getTopSubDispositions = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters, { forcedDisposition: 'Connected' });
  const limit = getLimit(req.query.limit, 10, 25);

  const [rows] = await pool.execute(
    `
      SELECT
        COALESCE(NULLIF(TRIM(sub_disposition), ''), 'Blank / Unknown') AS name,
        COUNT(*) AS value
      FROM cdr_calls
      ${where}
      GROUP BY COALESCE(NULLIF(TRIM(sub_disposition), ''), 'Blank / Unknown')
      ORDER BY value DESC
      LIMIT ${limit}
    `,
    params
  );

  res.json({
    data: rows.map((row) => ({
      name: normalizeName(row.name),
      value: toNumber(row.value)
    }))
  });
};

const getBottomSubDispositions = async (req, res) => {

  const filters = getFilters(req.query);

  const { where, params } =
    buildWhereClause(
      filters,
      { forcedDisposition: 'Connected' }
    );

  const limit =
    getLimit(req.query.limit, 5, 25);

  const [rows] = await pool.execute(
    `
      SELECT
        COALESCE(
          NULLIF(TRIM(sub_disposition), ''),
          'Blank / Unknown'
        ) AS name,

        COUNT(*) AS value

      FROM cdr_calls

      ${where}

      GROUP BY
        COALESCE(
          NULLIF(TRIM(sub_disposition), ''),
          'Blank / Unknown'
        )

      ORDER BY value ASC

      LIMIT ${limit}
    `,
    params
  );

  res.json({
    data: rows.map((row) => ({
      name: normalizeName(row.name),
      value: toNumber(row.value)
    }))
  });

};

const getWastedAttempts = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters, { forcedDisposition: 'Not Connected' });
  const limit = getLimit(req.query.limit, 10, 25);

  const [rows] = await pool.execute(
    `
      SELECT
        COALESCE(NULLIF(TRIM(sub_disposition), ''), 'Blank / Unknown') AS name,
        COUNT(*) AS value
      FROM cdr_calls
      ${where}
      GROUP BY COALESCE(NULLIF(TRIM(sub_disposition), ''), 'Blank / Unknown')
      ORDER BY value DESC
      LIMIT ${limit}
    `,
    params
  );

  res.json({
    data: rows.map((row) => ({
      name: normalizeName(row.name),
      value: toNumber(row.value)
    }))
  });
};

const getGroupDistribution = async (req, res) => {
  const filters = getFilters(req.query);
  const { where, params } = buildWhereClause(filters);
  const limit = getLimit(req.query.limit, 12, 30);

  const [rows] = await pool.execute(
    `
      SELECT
        COALESCE(NULLIF(TRIM(group_name), ''), 'Blank / Unknown') AS name,
        COUNT(*) AS value
      FROM cdr_calls
      ${where}
      GROUP BY COALESCE(NULLIF(TRIM(group_name), ''), 'Blank / Unknown')
      ORDER BY value DESC
      LIMIT ${limit}
    `,
    params
  );

  res.json({
    data: rows.map((row) => ({
      name: normalizeName(row.name),
      value: toNumber(row.value)
    }))
  });
};

const getCallsByMonth = async (req, res) => {

  const filters = getFilters(req.query);

  const { where, params } =
    buildWhereClause(filters);

  const safeWhere = appendCondition(
    where,
    "report_month IS NOT NULL AND TRIM(report_month) <> '' AND call_time IS NOT NULL"
  );

  const [rows] = await pool.execute(
    `
    SELECT

  YEAR(call_time) AS year,

  TRIM(report_month) AS month,

  COUNT(*) AS totalCalls,

  COUNT(
    CASE
      WHEN TRIM(disposition) = 'Connected'
      THEN 1
    END
  ) AS connectedCalls,

  COUNT(
  CASE
    WHEN TRIM(disposition) = 'Not Connected'
    THEN 1
  END
) AS notConnectedCalls

FROM cdr_calls

${safeWhere}

GROUP BY
  YEAR(call_time),
  TRIM(report_month)

ORDER BY
  MIN(call_time)

`,
params
);


console.log('CALLS BY MONTH');
console.log('REQ QUERY:', req.query);
console.log('FILTERS:', filters);
console.log('ROWS:', rows);


  const formatted = rows.map((item) => {

  const totalCalls =
    Number(item.totalCalls || 0);

  const connectedCalls =
    Number(item.connectedCalls || 0);

  const notConnectedCalls =
    Number(item.notConnectedCalls || 0);

  const othersCalls =
    totalCalls -
    connectedCalls -
    notConnectedCalls;

  const connected =
    (connectedCalls / totalCalls) * 100;

  const nonConnected =
    (notConnectedCalls / totalCalls) * 100;

  const others =
    (othersCalls / totalCalls) * 100;

  return {
    year: item.year,
    month: item.month,
    totalCalls,
    connected: Number(connected.toFixed(1)),
    nonConnected: Number(nonConnected.toFixed(1)),
    others: Number(others.toFixed(1))
  };

});

  res.json({
    data: formatted
  });
};


  const getCallsByYear = async (req, res) => {

  const [rows] = await pool.execute(`

    SELECT
      YEAR(call_time) AS year,
      COUNT(*) AS totalCalls

    FROM cdr_calls

    WHERE call_time IS NOT NULL

    GROUP BY YEAR(call_time)

    ORDER BY YEAR(call_time)

  `);

  res.json({
    data: rows
  });
};

const getFilterOptions = async (req, res) => {

  console.log("FILTER OPTIONS QUERY:", req.query);

  


  const filters = getFilters(req.query);

const groupFilter = buildWhereClause(
  filters,
  {
    ignore: [
      'groupName',
      'disposition',
      'subDisposition'
    ]
  }
);

const dispositionFilter = buildWhereClause(
  filters,
  {
    ignore: [
      'disposition',
      'subDisposition'
    ]
  }
);

const subDispositionFilter = buildWhereClause(
  filters,
  {
    ignore: [
      'subDisposition'
    ]
  }
);


  const [
    monthsRows,
    groupNamesRows,
    dispositionsRows,
    subDispositionsRows
  ] = await Promise.all([
    pool.execute(`
      SELECT DISTINCT report_month AS value
      FROM cdr_calls
      WHERE report_month IS NOT NULL
        AND TRIM(report_month) <> ''
    `),

   
    pool.execute(
  `
  SELECT DISTINCT group_name AS value
  FROM cdr_calls
  ${appendCondition(
    groupFilter.where,
    `group_name IS NOT NULL
     AND TRIM(group_name) <> ''`
  )}
  ORDER BY group_name
  LIMIT 1000
  `,
  groupFilter.params
),

    pool.execute(
  `
  SELECT DISTINCT disposition AS value
  FROM cdr_calls
  ${appendCondition(
  dispositionFilter.where,
  `disposition IS NOT NULL
   AND TRIM(disposition) <> ''`
)}


  ORDER BY disposition
  LIMIT 1000
  `,
  dispositionFilter.params
),

    pool.execute(
  `
  SELECT DISTINCT sub_disposition AS value
  FROM cdr_calls
${appendCondition(
  subDispositionFilter.where,
  `sub_disposition IS NOT NULL
   AND TRIM(sub_disposition) <> ''`
)}


  ORDER BY sub_disposition
  LIMIT 1000
  `,
  subDispositionFilter.params
)
  ]);

  const normalizeOptions = (rows) =>
    rows
      .map((row) => normalizeName(row.value, ''))
      .filter(Boolean);

  const databaseMonths = normalizeOptions(monthsRows[0]);

  const months = Array.from(
    new Set([...FUTURE_READY_MONTHS, ...databaseMonths])
  );

  res.json({
    data: {
      months,
      groupNames: normalizeOptions(groupNamesRows[0]),
      dispositions: normalizeOptions(dispositionsRows[0]),
      subDispositions: normalizeOptions(subDispositionsRows[0])
    }
  });
};

module.exports = {
  getCallsByHour,
  getCallsByMonth,
  getCallsByYear,
  getCallsByShift,
  getConnectedByHour,
  getFilterOptions,
  getGroupDistribution,
  getKpis,
  getOutcomeMix,
  getTopAgents,
  getTopSubDispositions,
  getBottomSubDispositions,
  getWastedAttempts
};
