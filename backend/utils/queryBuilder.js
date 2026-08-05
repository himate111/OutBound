const DEFAULT_MONTH = 'All';

const MONTH_NUMBERS = {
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

const hasFilterValue = (value) => {

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return (
    value !== undefined &&
    value !== null &&
    String(value).trim() !== '' &&
    String(value).trim().toLowerCase() !== 'all'
  );
};

const normalizeArray = (value) => {

  if (!value) return [];

  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  return [value];
};

const getFilters = (query = {}) => {

  const monthMap = {
    January: 'Jan',
    February: 'Feb',
    March: 'Mar',
    April: 'Apr',
    May: 'May',
    June: 'Jun',
    July: 'Jul',
    August: 'Aug',
    September: 'Sep',
    October: 'Oct',
    November: 'Nov',
    December: 'Dec'
  };

  const months = normalizeArray(query.month)
    .map(month => monthMap[month] || month);

  return {
    year: normalizeArray(query.year),
    month: months,
    groupName: normalizeArray(query.groupName),
    disposition: normalizeArray(query.disposition),
    subDisposition: normalizeArray(query.subDisposition)
  };
};

const addExactFilter = (
  clauses,
  params,
  column,
  value
) => {

  if (!hasFilterValue(value)) {
    return;
  }

  if (Array.isArray(value)) {

    const filteredValues = value.filter(
      item =>
        item &&
        String(item).toLowerCase() !== 'all'
    );

    if (!filteredValues.length) {
      return;
    }

    clauses.push(
      `TRIM(${column}) IN (${filteredValues
        .map(() => '?')
        .join(',')})`
    );

    params.push(...filteredValues);

    return;
  }

  clauses.push(
    `TRIM(${column}) = ?`
  );

  params.push(
    String(value).trim()
  );
};

const addMonthFilter = (clauses, params, value) => {
  if (!hasFilterValue(value)) return;

  const months = normalizeArray(value)
    .map((item) => String(item || '').trim())
    .filter((item) => item && item.toLowerCase() !== DEFAULT_MONTH.toLowerCase());

  if (!months.length) return;

  const fallbackMonthNumbers = [...new Set(
    months
      .map((month) => MONTH_NUMBERS[month])
      .filter(Boolean)
  )];
  const reportMonthPlaceholders = months.map(() => '?').join(',');

  if (!fallbackMonthNumbers.length) {
    // Preserve the historical exact report_month filter for non-calendar labels.
    clauses.push(`TRIM(report_month) IN (${reportMonthPlaceholders})`);
    params.push(...months);
    return;
  }

  const callTimeMonthPlaceholders = fallbackMonthNumbers.map(() => '?').join(',');
  clauses.push(
    `(TRIM(report_month) IN (${reportMonthPlaceholders})
      OR (
        (report_month IS NULL OR TRIM(report_month) = '')
        AND MONTH(call_time) IN (${callTimeMonthPlaceholders})
      ))`
  );
  params.push(...months, ...fallbackMonthNumbers);
};

const buildWhereClause = (
  filters = {},
  options = {}
) => {

  const clauses = [];
  const params = [];

  const ignore = new Set(
    options.ignore || []
  );

  // YEAR FILTER
  if (!ignore.has('year')) {

    if (hasFilterValue(filters.year)) {

  if (Array.isArray(filters.year)) {

    clauses.push(
      `YEAR(call_time) IN (${filters.year
        .map(() => '?')
        .join(',')})`
    );

    params.push(
      ...filters.year.map(Number)
    );

  } else {

    clauses.push(
      `YEAR(call_time) = ?`
    );

    params.push(
      Number(filters.year)
    );
  }
}
  }

  // MONTH FILTER
  if (
    !ignore.has('month') &&
    hasFilterValue(filters.month)
  ) {

    addMonthFilter(
      clauses,
      params,
      filters.month
    );
  }

  // GROUP NAME FILTER
  if (!ignore.has('groupName')) {

    addExactFilter(
      clauses,
      params,
      'group_name',
      filters.groupName
    );
  }

  // DISPOSITION FILTER
  if (options.forcedDisposition) {

    addExactFilter(
      clauses,
      params,
      'disposition',
      options.forcedDisposition
    );

  } else if (
    !ignore.has('disposition')
  ) {

    addExactFilter(
      clauses,
      params,
      'disposition',
      filters.disposition
    );
  }

  // SUB DISPOSITION FILTER
  if (
    !ignore.has('subDisposition')
  ) {

    addExactFilter(
      clauses,
      params,
      'sub_disposition',
      filters.subDisposition
    );
  }

  return {
    where: clauses.length
      ? `WHERE ${clauses.join(' AND ')}`
      : '',
    params
  };
};

const appendCondition = (
  where,
  condition
) => (

  where
    ? `${where} AND ${condition}`
    : `WHERE ${condition}`
);

const durationSecondsExpression = (
  column
) => (

  `CASE
    WHEN ${column} IS NULL
      OR TRIM(CAST(${column} AS CHAR)) = ''
    THEN NULL
    ELSE TIME_TO_SEC(${column})
  END`
);

module.exports = {
  DEFAULT_MONTH,
  appendCondition,
  buildWhereClause,
  durationSecondsExpression,
  getFilters,
  hasFilterValue
};
