/** Spark free-plan quotas (reference). Document dates use America/Los_Angeles. */
export const PROJECT_ID = 'saudepilates-170df';

export const CONSOLE_USAGE = `https://console.firebase.google.com/project/${PROJECT_ID}/usage`;
export const CONSOLE_FIRESTORE = `https://console.firebase.google.com/project/${PROJECT_ID}/firestore/usage`;
export const CONSOLE_AUTH = `https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`;
export const CONSOLE_HOSTING = `https://console.firebase.google.com/project/${PROJECT_ID}/hosting/usage`;

export const SPARK_LIMITS = {
  firestoreReads: 50000,
  firestoreWrites: 20000,
  firestoreDeletes: 20000,
  firestoreStorageBytes: 1073741824,
  authAccounts: 50000,
  hostingStorageBytes: 10 * 1024 ** 3,
  hostingTransferBytes: 10 * 1024 ** 3
};

export const SPARK_LIMIT_LABELS = {
  firestoreReads: '50.000 / dia',
  firestoreWrites: '20.000 / dia',
  firestoreDeletes: '20.000 / dia',
  firestoreStorage: '1 GiB',
  authAccounts: '50.000 MAU',
  hostingStorage: '10 GB',
  hostingTransfer: '10 GB / mês'
};

export function pacificDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KiB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MiB`;
  return `${(value / 1024 ** 3).toFixed(2)} GiB`;
}

export function parseSizeToBytes(input) {
  if (input == null || input === '') return null;
  if (typeof input === 'number' && Number.isFinite(input)) return Math.round(input);
  const raw = String(input).trim().replace(',', '.');
  const match = raw.match(/^([\d.]+)\s*(B|KiB|KB|MiB|MB|GiB|GB)?$/i);
  if (!match) {
    const asNum = Number(raw);
    return Number.isFinite(asNum) ? Math.round(asNum) : null;
  }
  const n = Number(match[1]);
  const unit = (match[2] || 'B').toUpperCase();
  const mult =
    unit === 'GIB' || unit === 'GB' ? 1024 ** 3
      : unit === 'MIB' || unit === 'MB' ? 1024 ** 2
        : unit === 'KIB' || unit === 'KB' ? 1024
          : 1;
  return Math.round(n * mult);
}

export function distanceLabel(value, limit) {
  if (value == null || !limit) return null;
  const pct = (Number(value) / Number(limit)) * 100;
  if (pct < 0.05) return '~0%';
  if (pct < 1) return `~${pct.toFixed(1).replace('.', ',')}%`;
  return `~${Math.round(pct)}%`;
}

/** Build table rows from a firebaseUsageDaily document. */
export function rowsFromSnapshot(snap) {
  if (!snap) return [];
  return [
    {
      key: 'firestoreReads',
      highlight: true,
      value: snap.firestoreReads ?? null,
      valueLabel: snap.firestoreReads != null ? String(snap.firestoreReads) : null,
      limit: SPARK_LIMITS.firestoreReads,
      limitLabel: SPARK_LIMIT_LABELS.firestoreReads,
      distanceLabel: distanceLabel(snap.firestoreReads, SPARK_LIMITS.firestoreReads),
      consoleUrl: CONSOLE_FIRESTORE
    },
    {
      key: 'firestoreWrites',
      value: snap.firestoreWrites ?? null,
      valueLabel: snap.firestoreWrites != null ? String(snap.firestoreWrites) : null,
      limit: SPARK_LIMITS.firestoreWrites,
      limitLabel: SPARK_LIMIT_LABELS.firestoreWrites,
      distanceLabel: distanceLabel(snap.firestoreWrites, SPARK_LIMITS.firestoreWrites),
      consoleUrl: CONSOLE_FIRESTORE
    },
    {
      key: 'firestoreDeletes',
      value: snap.firestoreDeletes ?? null,
      valueLabel: snap.firestoreDeletes != null ? String(snap.firestoreDeletes) : null,
      limit: SPARK_LIMITS.firestoreDeletes,
      limitLabel: SPARK_LIMIT_LABELS.firestoreDeletes,
      distanceLabel: distanceLabel(snap.firestoreDeletes, SPARK_LIMITS.firestoreDeletes),
      consoleUrl: CONSOLE_FIRESTORE
    },
    {
      key: 'firestoreStorage',
      value: snap.firestoreStorageBytes ?? null,
      valueLabel: snap.firestoreStorageBytes != null ? formatBytes(snap.firestoreStorageBytes) : null,
      limit: SPARK_LIMITS.firestoreStorageBytes,
      limitLabel: SPARK_LIMIT_LABELS.firestoreStorage,
      distanceLabel: distanceLabel(snap.firestoreStorageBytes, SPARK_LIMITS.firestoreStorageBytes),
      consoleUrl: CONSOLE_FIRESTORE
    },
    {
      key: 'authAccounts',
      value: snap.authAccounts ?? null,
      valueLabel: snap.authAccounts != null ? String(snap.authAccounts) : null,
      limit: SPARK_LIMITS.authAccounts,
      limitLabel: SPARK_LIMIT_LABELS.authAccounts,
      distanceLabel: distanceLabel(snap.authAccounts, SPARK_LIMITS.authAccounts),
      consoleUrl: CONSOLE_AUTH
    },
    {
      key: 'hostingStorage',
      value: snap.hostingStorageBytes ?? null,
      valueLabel: snap.hostingStorageBytes != null ? formatBytes(snap.hostingStorageBytes) : null,
      limit: SPARK_LIMITS.hostingStorageBytes,
      limitLabel: SPARK_LIMIT_LABELS.hostingStorage,
      distanceLabel: distanceLabel(snap.hostingStorageBytes, SPARK_LIMITS.hostingStorageBytes),
      consoleUrl: CONSOLE_HOSTING
    },
    {
      key: 'hostingTransfer',
      value: snap.hostingTransferBytes ?? null,
      valueLabel: snap.hostingTransferBytes != null ? formatBytes(snap.hostingTransferBytes) : null,
      limit: SPARK_LIMITS.hostingTransferBytes,
      limitLabel: SPARK_LIMIT_LABELS.hostingTransfer,
      distanceLabel: distanceLabel(snap.hostingTransferBytes, SPARK_LIMITS.hostingTransferBytes),
      consoleUrl: CONSOLE_HOSTING
    }
  ];
}
