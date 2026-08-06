const pool = require('../db/connection');
const { parse } = require('csv-parse/sync');
const { performance } = require('perf_hooks');
const {
  IMPORT_FIELDS,
  ingestOutboundCandidates
} = require('../services/outboundImportService');
const {
  appendCondition,
  buildWhereClause,
  durationSecondsExpression,
  getFilters
} = require('../utils/queryBuilder');

const OUTCOME_ORDER = ['Connected', 'Not Connected', 'Autosave', 'Call Back', 'Blank / Unknown'];
const SHIFT_ORDER = ['Morning Shift', 'Evening Shift', 'Night Shift'];
const FUTURE_READY_MONTHS = [];
const CONNECTED_THRESHOLD_SECONDS = 3;
const AGENT_DURATION_SECONDS = durationSecondsExpression('agent_durn');
const AGENT_DURATION_CLASSIFICATION = {
  connected: `(${AGENT_DURATION_SECONDS}) >= ${CONNECTED_THRESHOLD_SECONDS}`,
  notConnected: `(${AGENT_DURATION_SECONDS}) < ${CONNECTED_THRESHOLD_SECONDS}`,
  others: `(${AGENT_DURATION_SECONDS}) IS NULL`
};

const HEADER_ALIASES = {
  sr_no: 'sr_no',
  sl_no: 'sr_no',
  serial_no: 'sr_no',
  serial_number: 'sr_no',
  did_no: 'did_no',
  did_number: 'did_no',
  group_name: 'group_name',
  called_no: 'called_no',
  called_number: 'called_no',
  call_time: 'call_time',
  call_datetime: 'call_time',
  call_start_time: 'call_time',
  start_time: 'call_time',
  ring_durn: 'ring_durn',
  ring_duration: 'ring_durn',
  ivr_dur: 'ivr_dur',
  ivr_duration: 'ivr_dur',
  queue_durn: 'queue_durn',
  queue_duration: 'queue_durn',
  agent_durn: 'agent_durn',
  agent_duration: 'agent_durn',
  hold_durn: 'hold_durn',
  hold_duration: 'hold_durn',
  total_durn: 'total_durn',
  total_duration: 'total_durn',
  durn: 'total_durn',
  call_mode: 'call_mode',
  c_m: 'call_mode',
  agent_id: 'agent_id',
  call_type: 'call_type',
  acd: 'acd',
  disposition: 'disposition',
  sub_disposition: 'sub_disposition',
  report_month: 'report_month'
};

const TIMESTAMP_HEADER_FORMATS = {
  call_time: 'legacy',
  call_datetime: 'legacy',
  call_start_time: 'modern',
  start_time: 'modern'
};

const IGNORED_HEADER_ALIASES = {
  call_end_time: 'call_end_time'
};

const MIN_RECOGNIZED_HEADERS = 3;

// TEMPORARY DEVELOPMENT DIAGNOSTICS:
// Enable only while profiling with IMPORT_DIAGNOSTICS=true.
const ENABLE_IMPORT_DIAGNOSTICS = process.env.IMPORT_DIAGNOSTICS === 'true';

const FIELD_LENGTHS = {
  did_no: 50,
  group_name: 255,
  called_no: 50,
  ring_durn: 20,
  ivr_dur: 20,
  queue_durn: 20,
  agent_durn: 20,
  hold_durn: 20,
  total_durn: 20,
  call_mode: 10,
  agent_id: 50,
  call_type: 50,
  acd: 20,
  disposition: 100,
  sub_disposition: 255,
  report_month: 20
};

const normalizeHeader = (value) => String(value || '')
  .replace(/^\uFEFF/, '')
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^_|_$/g, '');

const normalizeText = (value) => {
  if (value === undefined || value === null) return null;
  const normalized = String(value).trim();
  return normalized === '' ? null : normalized;
};

const normalizeCallTime = (value) => {
  const input = normalizeText(value);
  if (!input) return null;

  const isoMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  const usMatch = input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])$/);

  let year;
  let month;
  let day;
  let hour;
  let minute;
  let second;

  if (isoMatch) {
    [, year, month, day, hour = '00', minute = '00', second = '00'] = isoMatch;
  } else if (usMatch) {
    const [, sourceMonth, sourceDay, sourceYear, sourceHour, sourceMinute, sourceSecond = '00', meridiem] = usMatch;
    const hourNumber = Number(sourceHour);
    if (hourNumber < 1 || hourNumber > 12) return null;

    year = sourceYear;
    month = String(sourceMonth).padStart(2, '0');
    day = String(sourceDay).padStart(2, '0');
    hour = String((hourNumber % 12) + (meridiem.toLowerCase() === 'pm' ? 12 : 0)).padStart(2, '0');
    minute = sourceMinute;
    second = sourceSecond;
  } else {
    return null;
  }

  const date = new Date(Date.UTC(year, Number(month) - 1, day, hour, minute, second));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day) ||
    date.getUTCHours() !== Number(hour) ||
    date.getUTCMinutes() !== Number(minute) ||
    date.getUTCSeconds() !== Number(second)
  ) {
    return null;
  }

  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

const normalizeDuration = (value) => {
  const input = normalizeText(value);
  if (!input) return null;

  if (/^\d+$/.test(input)) {
    const seconds = Number(input);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  const match = input.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (!match || Number(match[2]) > 59 || Number(match[3]) > 59) return null;

  return `${String(Number(match[1] || 0)).padStart(2, '0')}:${String(Number(match[2])).padStart(2, '0')}:${match[3]}`;
};

const getHeaderCandidate = (cells, rowNumber, rowIndex) => {
  const headers = cells.map((cell) => String(cell || '').trim());
  const normalizedHeaders = headers.map(normalizeHeader);
  const destinationSources = new Map();
  const timestampFormats = new Set();
  const ignoredColumns = new Set();

  normalizedHeaders.forEach((normalizedHeader, index) => {
    const destinationField = HEADER_ALIASES[normalizedHeader];
    if (destinationField) {
      const sources = destinationSources.get(destinationField) || [];
      sources.push(headers[index]);
      destinationSources.set(destinationField, sources);
    }

    if (TIMESTAMP_HEADER_FORMATS[normalizedHeader]) {
      timestampFormats.add(TIMESTAMP_HEADER_FORMATS[normalizedHeader]);
    }

    if (IGNORED_HEADER_ALIASES[normalizedHeader]) {
      ignoredColumns.add(IGNORED_HEADER_ALIASES[normalizedHeader]);
    }
  });

  const duplicateDestinations = [...destinationSources.entries()]
    .filter(([, sources]) => sources.length > 1)
    .map(([field]) => field);
  const recognizedCount = destinationSources.size + ignoredColumns.size;

  return {
    headers,
    rowNumber,
    rowIndex,
    destinationSources,
    duplicateDestinations,
    ignoredColumns: [...ignoredColumns],
    recognizedCount,
    timestampFormats: [...timestampFormats],
    hasBothTimestampFormats: timestampFormats.size > 1,
    isValid: (
      timestampFormats.size === 1 &&
      recognizedCount >= MIN_RECOGNIZED_HEADERS &&
      duplicateDestinations.length === 0
    )
  };
};

const buildRowObject = (headers, cells) => Object.fromEntries(
  headers.map((header, index) => [header, cells[index]])
);

const csvRowToRecord = (row, headerMap) => {
  const record = Object.fromEntries(IMPORT_FIELDS.map((field) => [field, null]));

  for (const [header, value] of Object.entries(row)) {
    const field = headerMap[header];
    if (field) record[field] = normalizeText(value);
  }

  if (Object.values(record).every((value) => value === null)) {
    return { valid: false, reason: 'blank' };
  }

  if (record.sr_no !== null && !/^\d+$/.test(record.sr_no)) {
    return { valid: false, reason: 'invalid serial number' };
  }

  record.call_time = normalizeCallTime(record.call_time);
  if (!record.call_time) return { valid: false, reason: 'invalid call time' };

  for (const field of ['ring_durn', 'ivr_dur', 'queue_durn', 'agent_durn', 'hold_durn', 'total_durn']) {
    const sourceValue = record[field];
    const normalized = normalizeDuration(sourceValue);
    if (sourceValue !== null && normalized === null) {
      return { valid: false, reason: `invalid ${field}` };
    }
    record[field] = normalized;
  }

  for (const [field, maxLength] of Object.entries(FIELD_LENGTHS)) {
    if (record[field] && record[field].length > maxLength) {
      return { valid: false, reason: `${field} is too long` };
    }
  }

  return { valid: true, record };
};

const recordFingerprint = (record) => IMPORT_FIELDS
  .map((field) => record[field] ?? '')
  .join('\u001F');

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

  const avgTalkDuration = AGENT_DURATION_SECONDS;


const [filteredRows] = await pool.execute(
  `
  SELECT

    COUNT(*) AS filteredCalls,

    COUNT(
      CASE
        WHEN ${AGENT_DURATION_CLASSIFICATION.connected}
        THEN 1
      END
    ) AS connectedCalls,

    COUNT(
      CASE
        WHEN ${AGENT_DURATION_CLASSIFICATION.notConnected}
        THEN 1
      END
    ) AS notConnected,

    COUNT(
      CASE
        WHEN ${AGENT_DURATION_CLASSIFICATION.others}
        THEN 1
      END
    ) AS otherCalls,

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
    toNumber(result.otherCalls);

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

  const effectiveMonth = "COALESCE(NULLIF(TRIM(report_month), ''), DATE_FORMAT(call_time, '%b'))";

  const safeWhere = appendCondition(
    where,
    'call_time IS NOT NULL'
  );

  const [rows] = await pool.execute(
    `
    SELECT

  YEAR(call_time) AS year,

  ${effectiveMonth} AS month,

  COUNT(*) AS totalCalls,

  COUNT(
    CASE
      WHEN ${AGENT_DURATION_CLASSIFICATION.connected}
      THEN 1
    END
  ) AS connectedCalls,

  COUNT(
  CASE
    WHEN ${AGENT_DURATION_CLASSIFICATION.notConnected}
    THEN 1
  END
) AS notConnectedCalls,

  COUNT(
    CASE
      WHEN ${AGENT_DURATION_CLASSIFICATION.others}
      THEN 1
    END
  ) AS otherCalls

FROM cdr_calls

${safeWhere}

GROUP BY
  YEAR(call_time),
  ${effectiveMonth}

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
    Number(item.otherCalls || 0);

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
      SELECT DISTINCT
        COALESCE(NULLIF(TRIM(report_month), ''), DATE_FORMAT(call_time, '%b')) AS value
      FROM cdr_calls
      WHERE (report_month IS NOT NULL AND TRIM(report_month) <> '')
         OR call_time IS NOT NULL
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

const importCsv = async (req, res) => {
  if (!req.file) {
    const error = new Error('Choose a CSV file to import.');
    error.status = 400;
    throw error;
  }

  const importStartedAt = ENABLE_IMPORT_DIAGNOSTICS ? performance.now() : null;
  const diagnostics = ENABLE_IMPORT_DIAGNOSTICS ? {
    processedRows: 0,
    validCandidateRows: 0,
    inFileDuplicateRows: 0,
    existingDatabaseDuplicateRows: 0,
    insertedRows: 0,
    invalidRows: 0,
    stagingChunkCount: 0,
    parseMs: 0,
    validationMs: 0,
    stagingInsertMs: 0,
    duplicateComparisonMs: 0,
    finalInsertMs: 0
  } : null;
  const csv = req.file.buffer.toString('utf8');
  let rawRows;

  try {
    const parseStartedAt = diagnostics ? performance.now() : null;
    rawRows = parse(csv, {
      bom: true,
      trim: true,
      skip_empty_lines: false,
      relax_column_count: true,
      max_record_size: 1024 * 1024
    });
    if (diagnostics) {
      diagnostics.parseMs = performance.now() - parseStartedAt;
    }
  } catch (parseError) {
    const error = new Error(`The CSV could not be read: ${parseError.message}`);
    error.status = 400;
    throw error;
  }

  const headerCandidates = rawRows
    .map((cells, index) => ({ cells, index }))
    .filter(({ cells }) => cells.some((cell) => normalizeText(cell) !== null))
    .slice(0, 2)
    .map(({ cells, index }) => getHeaderCandidate(cells, index + 1, index));

  const mixedTimestampCandidate = headerCandidates.find(
    (candidate) => candidate.hasBothTimestampFormats
  );
  if (mixedTimestampCandidate) {
    const error = new Error(
      `Header row ${mixedTimestampCandidate.rowNumber} cannot include both Call Time and Call Start Time.`
    );
    error.status = 400;
    throw error;
  }

  const duplicateDestinationCandidate = headerCandidates.find(
    (candidate) => candidate.duplicateDestinations.length > 0
  );
  if (duplicateDestinationCandidate) {
    const error = new Error(
      `Header row ${duplicateDestinationCandidate.rowNumber} maps more than one column to: ${duplicateDestinationCandidate.duplicateDestinations.join(', ')}.`
    );
    error.status = 400;
    throw error;
  }

  const validCandidates = headerCandidates.filter((candidate) => candidate.isValid);
  if (!validCandidates.length) {
    const error = new Error(
      `Could not identify an outbound CDR header row in the first two non-empty rows. Include a Call Time or Call Start Time column and at least ${MIN_RECOGNIZED_HEADERS} recognized outbound columns.`
    );
    error.status = 400;
    throw error;
  }

  validCandidates.sort((left, right) => right.recognizedCount - left.recognizedCount);
  if (
    validCandidates.length > 1 &&
    validCandidates[0].recognizedCount === validCandidates[1].recognizedCount
  ) {
    const error = new Error('The first two non-empty rows are both plausible outbound CDR header rows. Please provide an unambiguous CSV.');
    error.status = 400;
    throw error;
  }

  const headerCandidate = validCandidates[0];
  const headerMap = Object.fromEntries(
    headerCandidate.headers.map((header) => [header, HEADER_ALIASES[normalizeHeader(header)]])
  );
  const rows = rawRows.slice(headerCandidate.rowIndex + 1)
    .map((cells) => buildRowObject(headerCandidate.headers, cells));
  const ignoredColumns = headerCandidate.ignoredColumns;
  const warnings = ignoredColumns.includes('call_end_time')
    ? ['Call End Time was accepted but not stored during Stage 1.']
    : [];

  const summary = {
    totalRows: rows.length,
    importedRows: 0,
    skippedRows: 0,
    failedRows: 0,
    duplicateRows: 0,
    invalidRows: 0,
    blankRows: 0,
    detectedFormat: headerCandidate.timestampFormats[0],
    headerRow: headerCandidate.rowNumber,
    ignoredColumns,
    warnings,
    errors: []
  };
  const fileRecords = new Set();
  const candidateRecords = [];

  for (const [index, row] of rows.entries()) {
    if (diagnostics) diagnostics.processedRows += 1;
    const validationStartedAt = diagnostics ? performance.now() : null;
    const result = csvRowToRecord(row, headerMap);
    if (diagnostics) {
      diagnostics.validationMs += performance.now() - validationStartedAt;
    }
    if (!result.valid) {
      summary.skippedRows += 1;
      if (result.reason === 'blank') {
        summary.blankRows += 1;
      } else {
        summary.invalidRows += 1;
        if (diagnostics) diagnostics.invalidRows += 1;
      }
      if (summary.errors.length < 10) {
        summary.errors.push({ row: headerCandidate.rowNumber + index + 1, reason: result.reason });
      }
      continue;
    }

    const fingerprint = recordFingerprint(result.record);
    if (fileRecords.has(fingerprint)) {
      summary.skippedRows += 1;
      summary.duplicateRows += 1;
      if (diagnostics) diagnostics.inFileDuplicateRows += 1;
      if (summary.errors.length < 10) {
        summary.errors.push({ row: headerCandidate.rowNumber + index + 1, reason: 'duplicate row in CSV' });
      }
      continue;
    }
    fileRecords.add(fingerprint);
    candidateRecords.push(result.record);
    if (diagnostics) diagnostics.validCandidateRows += 1;
  }

  const ingestion = await ingestOutboundCandidates({
    pool,
    records: candidateRecords,
    diagnostics,
    onStagingChunk: diagnostics ? ({ stagedRows, totalCandidateRows, stagingChunkCount }) => {
      console.info('[TEMP import diagnostics] staging progress', {
        stagedRows,
        totalCandidateRows,
        stagingChunkCount
      });
    } : undefined
  });

  summary.importedRows += ingestion.insertedRows;
  summary.skippedRows += ingestion.existingDatabaseDuplicateRows;
  summary.duplicateRows += ingestion.existingDatabaseDuplicateRows;

  if (diagnostics) {
    console.info('[TEMP import diagnostics] summary', {
      ...diagnostics,
      totalMs: performance.now() - importStartedAt
    });
  }
  res.status(200).json({ data: summary });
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
  getWastedAttempts,
  importCsv
};
