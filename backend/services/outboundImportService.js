const { performance } = require('perf_hooks');

const IMPORT_FIELDS = [
  'sr_no',
  'did_no',
  'group_name',
  'called_no',
  'call_time',
  'ring_durn',
  'ivr_dur',
  'queue_durn',
  'agent_durn',
  'hold_durn',
  'total_durn',
  'call_mode',
  'agent_id',
  'call_type',
  'acd',
  'disposition',
  'sub_disposition',
  'report_month'
];

const DEFAULT_STAGING_CHUNK_SIZE = 500;
const TEMPORARY_TABLE_NAME = 'outbound_import_stage';

const getConfiguredChunkSize = () => {
  const configuredChunkSize = Number(process.env.OUTBOUND_IMPORT_STAGING_CHUNK_SIZE);

  return Number.isInteger(configuredChunkSize) && configuredChunkSize > 0
    ? configuredChunkSize
    : DEFAULT_STAGING_CHUNK_SIZE;
};

const TEMPORARY_TABLE_SQL = `
  CREATE TEMPORARY TABLE ${TEMPORARY_TABLE_NAME} (
    sr_no BIGINT NULL,
    did_no VARCHAR(50) NULL,
    group_name VARCHAR(255) NULL,
    called_no VARCHAR(50) NULL,
    call_time DATETIME NULL,
    ring_durn VARCHAR(20) NULL,
    ivr_dur VARCHAR(20) NULL,
    queue_durn VARCHAR(20) NULL,
    agent_durn VARCHAR(20) NULL,
    hold_durn VARCHAR(20) NULL,
    total_durn VARCHAR(20) NULL,
    call_mode VARCHAR(10) NULL,
    agent_id VARCHAR(50) NULL,
    call_type VARCHAR(50) NULL,
    acd VARCHAR(20) NULL,
    disposition VARCHAR(100) NULL,
    sub_disposition VARCHAR(255) NULL,
    report_month VARCHAR(20) NULL
  ) ENGINE=InnoDB
`;

const duplicateCondition = (existingAlias, stagedAlias) => IMPORT_FIELDS
  .map((field) => `${existingAlias}.${field} <=> ${stagedAlias}.${field}`)
  .join(' AND ');

const buildStagingInsertSql = (recordCount) => {
  const valuePlaceholders = `(${IMPORT_FIELDS.map(() => '?').join(', ')})`;

  return `INSERT INTO ${TEMPORARY_TABLE_NAME} (${IMPORT_FIELDS.join(', ')}) VALUES ${Array(recordCount).fill(valuePlaceholders).join(', ')}`;
};

const getChunkValues = (records) => records.flatMap((record) =>
  IMPORT_FIELDS.map((field) => record[field])
);

const now = (diagnostics) => (diagnostics ? performance.now() : null);

const addElapsed = (diagnostics, field, startedAt) => {
  if (diagnostics) diagnostics[field] += performance.now() - startedAt;
};

const ingestOutboundCandidates = async ({
  pool,
  records,
  chunkSize = getConfiguredChunkSize(),
  diagnostics,
  onStagingChunk
}) => {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new Error('Outbound import staging chunk size must be a positive integer.');
  }

  if (!records.length) {
    return {
      insertedRows: 0,
      existingDatabaseDuplicateRows: 0,
      stagingChunkCount: 0
    };
  }

  const connection = await pool.getConnection();
  let transactionStarted = false;
  let temporaryTableCreated = false;

  try {
    // A temporary table belongs only to this dedicated connection, so concurrent
    // imports may safely reuse this fixed internal name.
    await connection.query(`DROP TEMPORARY TABLE IF EXISTS ${TEMPORARY_TABLE_NAME}`);
    await connection.beginTransaction();
    transactionStarted = true;

    await connection.query(TEMPORARY_TABLE_SQL);
    temporaryTableCreated = true;

    for (let start = 0; start < records.length; start += chunkSize) {
      const chunk = records.slice(start, start + chunkSize);
      const stagingStartedAt = now(diagnostics);
      await connection.execute(buildStagingInsertSql(chunk.length), getChunkValues(chunk));
      addElapsed(diagnostics, 'stagingInsertMs', stagingStartedAt);

      if (diagnostics) diagnostics.stagingChunkCount += 1;
      if (onStagingChunk) {
        onStagingChunk({
          stagedRows: Math.min(start + chunk.length, records.length),
          totalCandidateRows: records.length,
          stagingChunkCount: diagnostics?.stagingChunkCount
        });
      }
    }

    const duplicateComparisonStartedAt = now(diagnostics);
    const [duplicateRows] = await connection.query(
      `SELECT COUNT(*) AS duplicateRows
       FROM ${TEMPORARY_TABLE_NAME} AS staged
       WHERE EXISTS (
         SELECT 1
         FROM cdr_calls AS existing
         WHERE ${duplicateCondition('existing', 'staged')}
         LIMIT 1
       )`
    );
    addElapsed(diagnostics, 'duplicateComparisonMs', duplicateComparisonStartedAt);
    const existingDatabaseDuplicateRows = Number(duplicateRows[0].duplicateRows || 0);

    const finalInsertStartedAt = now(diagnostics);
    const [insertResult] = await connection.query(
      `INSERT INTO cdr_calls (${IMPORT_FIELDS.join(', ')})
       SELECT ${IMPORT_FIELDS.map((field) => `staged.${field}`).join(', ')}
       FROM ${TEMPORARY_TABLE_NAME} AS staged
       WHERE NOT EXISTS (
         SELECT 1
         FROM cdr_calls AS existing
         WHERE ${duplicateCondition('existing', 'staged')}
         LIMIT 1
       )`
    );
    addElapsed(diagnostics, 'finalInsertMs', finalInsertStartedAt);

    await connection.commit();

    if (diagnostics) {
      diagnostics.existingDatabaseDuplicateRows += existingDatabaseDuplicateRows;
      diagnostics.insertedRows += insertResult.affectedRows;
    }

    return {
      insertedRows: insertResult.affectedRows,
      existingDatabaseDuplicateRows,
      stagingChunkCount: Math.ceil(records.length / chunkSize)
    };
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback().catch(() => undefined);
    }
    throw error;
  } finally {
    if (temporaryTableCreated) {
      await connection.query(`DROP TEMPORARY TABLE IF EXISTS ${TEMPORARY_TABLE_NAME}`).catch(() => undefined);
    }
    connection.release();
  }
};

module.exports = {
  DEFAULT_STAGING_CHUNK_SIZE,
  IMPORT_FIELDS,
  TEMPORARY_TABLE_SQL,
  getConfiguredChunkSize,
  ingestOutboundCandidates
};
