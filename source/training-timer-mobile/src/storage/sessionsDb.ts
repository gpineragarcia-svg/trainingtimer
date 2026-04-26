import * as SQLite from "expo-sqlite";

export type PersistedSession = {
  id: string;
  name: string;
  startedAtMs: number;
  endedAtMs: number;
  totalDurationMs: number;
  lapMarks: number[];
  blocks: PersistedSessionBlock[];
};

export type PersistedSessionBlock = {
  type: "training" | "rest";
  name?: string | null;
  startedAtMs: number;
  endedAtMs: number;
  durationMs: number;
};

type SessionRow = {
  id: string;
  name: string;
  started_at_ms: number;
  ended_at_ms: number;
  total_duration_ms: number;
};

type LapRow = {
  session_id: string;
  lap_mark_ms: number;
  lap_index: number;
};

type BlockRow = {
  session_id: string;
  block_index: number;
  block_type: "training" | "rest";
  block_name: string | null;
  started_at_ms: number;
  ended_at_ms: number;
  duration_ms: number;
};

type SettingRow = {
  setting_value: string;
};

const DATABASE_NAME = "trainingtimer.db";
const SELECTED_REST_SECONDS_KEY = "selected_rest_seconds";
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase() {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  return databasePromise;
}

export async function initializeSessionsStorage() {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      started_at_ms INTEGER NOT NULL,
      ended_at_ms INTEGER NOT NULL,
      total_duration_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS session_laps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      lap_index INTEGER NOT NULL,
      lap_mark_ms INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS session_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      block_index INTEGER NOT NULL,
      block_type TEXT NOT NULL,
      block_name TEXT,
      started_at_ms INTEGER NOT NULL,
      ended_at_ms INTEGER NOT NULL,
      duration_ms INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      setting_key TEXT PRIMARY KEY NOT NULL,
      setting_value TEXT NOT NULL
    );
  `);

  const blockTableColumns = await db.getAllAsync<{ name: string }>(
    "PRAGMA table_info(session_blocks)"
  );
  const hasBlockNameColumn = blockTableColumns.some(
    (column) => column.name === "block_name"
  );
  if (!hasBlockNameColumn) {
    await db.execAsync("ALTER TABLE session_blocks ADD COLUMN block_name TEXT");
  }
}

export async function saveSession(session: PersistedSession) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `
        INSERT OR REPLACE INTO sessions (
          id,
          name,
          started_at_ms,
          ended_at_ms,
          total_duration_ms
        ) VALUES (?, ?, ?, ?, ?)
      `,
      [
        session.id,
        session.name,
        session.startedAtMs,
        session.endedAtMs,
        session.totalDurationMs
      ]
    );

    await db.runAsync("DELETE FROM session_laps WHERE session_id = ?", [
      session.id
    ]);

    for (let index = 0; index < session.lapMarks.length; index += 1) {
      await db.runAsync(
        `
          INSERT INTO session_laps (
            session_id,
            lap_index,
            lap_mark_ms
          ) VALUES (?, ?, ?)
        `,
        [session.id, index, session.lapMarks[index]]
      );
    }

    await db.runAsync("DELETE FROM session_blocks WHERE session_id = ?", [
      session.id
    ]);

    for (let index = 0; index < session.blocks.length; index += 1) {
      const block = session.blocks[index];
      await db.runAsync(
        `
          INSERT INTO session_blocks (
            session_id,
            block_index,
            block_type,
            block_name,
            started_at_ms,
            ended_at_ms,
            duration_ms
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          session.id,
          index,
          block.type,
          block.name ?? null,
          block.startedAtMs,
          block.endedAtMs,
          block.durationMs
        ]
      );
    }
  });
}

export async function deleteSession(sessionId: string) {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM sessions WHERE id = ?", [sessionId]);
}

export async function listSessions(): Promise<PersistedSession[]> {
  const db = await getDatabase();

  const sessionRows = await db.getAllAsync<SessionRow>(
    `
      SELECT
        id,
        name,
        started_at_ms,
        ended_at_ms,
        total_duration_ms
      FROM sessions
      ORDER BY started_at_ms DESC
    `
  );

  const lapRows = await db.getAllAsync<LapRow>(
    `
      SELECT
        session_id,
        lap_mark_ms,
        lap_index
      FROM session_laps
      ORDER BY session_id ASC, lap_index ASC
    `
  );

  const blockRows = await db.getAllAsync<BlockRow>(
    `
      SELECT
        session_id,
        block_index,
        block_type,
        block_name,
        started_at_ms,
        ended_at_ms,
        duration_ms
      FROM session_blocks
      ORDER BY session_id ASC, block_index ASC
    `
  );

  const lapMarksBySessionId = new Map<string, number[]>();
  for (const lapRow of lapRows) {
    const current = lapMarksBySessionId.get(lapRow.session_id) ?? [];
    current.push(lapRow.lap_mark_ms);
    lapMarksBySessionId.set(lapRow.session_id, current);
  }

  const blocksBySessionId = new Map<string, PersistedSessionBlock[]>();
  for (const blockRow of blockRows) {
    const current = blocksBySessionId.get(blockRow.session_id) ?? [];
    current.push({
      type: blockRow.block_type,
      name: blockRow.block_name,
      startedAtMs: blockRow.started_at_ms,
      endedAtMs: blockRow.ended_at_ms,
      durationMs: blockRow.duration_ms
    });
    blocksBySessionId.set(blockRow.session_id, current);
  }

  return sessionRows.map((sessionRow) => ({
    id: sessionRow.id,
    name: sessionRow.name,
    startedAtMs: sessionRow.started_at_ms,
    endedAtMs: sessionRow.ended_at_ms,
    totalDurationMs: sessionRow.total_duration_ms,
    lapMarks: lapMarksBySessionId.get(sessionRow.id) ?? [],
    blocks: blocksBySessionId.get(sessionRow.id) ?? []
  }));
}

export async function loadSelectedRestSeconds(): Promise<number | null | undefined> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingRow>(
    `
      SELECT setting_value
      FROM app_settings
      WHERE setting_key = ?
    `,
    [SELECTED_REST_SECONDS_KEY]
  );

  if (!row) {
    return undefined;
  }

  if (row.setting_value === "none") {
    return null;
  }

  const parsed = Number.parseInt(row.setting_value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined;
  }

  return parsed;
}

export async function saveSelectedRestSeconds(
  selectedRestSeconds: number | null
) {
  const db = await getDatabase();
  if (selectedRestSeconds === null) {
    await db.runAsync(
      `
        INSERT OR REPLACE INTO app_settings (
          setting_key,
          setting_value
        ) VALUES (?, ?)
      `,
      [SELECTED_REST_SECONDS_KEY, "none"]
    );
  } else {
    await db.runAsync(
      `
        INSERT OR REPLACE INTO app_settings (
          setting_key,
          setting_value
        ) VALUES (?, ?)
      `,
      [SELECTED_REST_SECONDS_KEY, `${selectedRestSeconds}`]
    );
  }
}
