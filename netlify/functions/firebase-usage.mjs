import { GoogleAuth } from 'google-auth-library';

// Reuse the same Netlify/Vite Firebase env already configured for the web app.
const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'saudepilates-170df';
const WEB_API_KEY = process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_WEB_API_KEY || '';
const SPARK = {
  reads: 50000,
  writes: 20000,
  deletes: 20000,
  storageBytes: 1073741824
};

function json(status, body) {
  return {
    statusCode: status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(body)
  };
}

function parseServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.client_email || !parsed?.private_key) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KiB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MiB`;
  return `${(value / 1024 ** 3).toFixed(2)} GiB`;
}

function dayKey(iso) {
  return String(iso || '').slice(0, 10);
}

async function verifyIdToken(idToken) {
  if (!WEB_API_KEY) {
    throw new Error('VITE_FIREBASE_API_KEY is not configured');
  }
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(WEB_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );
  if (!res.ok) {
    throw new Error('Invalid auth token');
  }
  const data = await res.json();
  const user = (data.users || [])[0];
  if (!user?.localId) {
    throw new Error('Invalid auth token');
  }
  return { uid: user.localId, email: user.email };
}

async function isSuperAdmin(uid, accessToken) {
  const docUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${uid}`;
  const res = await fetch(docUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) return false;
  const doc = await res.json();
  return doc?.fields?.superAdmin?.booleanValue === true;
}

async function fetchMetric(accessToken, metricType, aligner = 'ALIGN_SUM') {
  const end = new Date();
  const start = new Date(end.getTime() - 8 * 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    filter: `metric.type="${metricType}"`,
    'interval.startTime': start.toISOString(),
    'interval.endTime': end.toISOString(),
    'aggregation.alignmentPeriod': '86400s',
    'aggregation.perSeriesAligner': aligner,
    'aggregation.crossSeriesReducer': aligner === 'ALIGN_SUM' ? 'REDUCE_SUM' : 'REDUCE_MEAN'
  });
  const url = `https://monitoring.googleapis.com/v3/projects/${PROJECT_ID}/timeSeries?${params}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Monitoring error for ${metricType}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const series = data.timeSeries?.[0];
  const points = series?.points || [];
  return points.map((point) => ({
    endTime: point.interval?.endTime,
    value: Number(point.value?.int64Value ?? point.value?.doubleValue ?? 0)
  }));
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
      },
      body: ''
    };
  }

  if (event.httpMethod !== 'GET') {
    return json(405, { error: 'Method not allowed' });
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!idToken) {
    return json(401, { error: 'Missing Authorization bearer token' });
  }

  const serviceAccount = parseServiceAccount();
  if (!serviceAccount) {
    return json(503, {
      error:
        'FIREBASE_SERVICE_ACCOUNT_JSON must be the full service account JSON ' +
        '(type, project_id, private_key, client_email, …), not only the private key. ' +
        'Also use `netlify dev` locally so the function can read .env.'
    });
  }

  try {
    const user = await verifyIdToken(idToken);

    const authClient = new GoogleAuth({
      credentials: serviceAccount,
      scopes: [
        'https://www.googleapis.com/auth/cloud-platform',
        'https://www.googleapis.com/auth/datastore',
        'https://www.googleapis.com/auth/monitoring.read'
      ]
    });
    const client = await authClient.getClient();
    const accessTokenResponse = await client.getAccessToken();
    const accessToken = accessTokenResponse?.token || accessTokenResponse;
    if (!accessToken) {
      return json(500, { error: 'Could not obtain Google access token' });
    }

    const allowed = await isSuperAdmin(user.uid, accessToken);
    if (!allowed) {
      return json(403, { error: 'Super admin access required' });
    }

    const [reads, writes, deletes, storage] = await Promise.all([
      fetchMetric(accessToken, 'firestore.googleapis.com/document/read_count', 'ALIGN_SUM'),
      fetchMetric(accessToken, 'firestore.googleapis.com/document/write_count', 'ALIGN_SUM'),
      fetchMetric(accessToken, 'firestore.googleapis.com/document/delete_count', 'ALIGN_SUM'),
      fetchMetric(accessToken, 'firestore.googleapis.com/storage/data_and_index_storage_bytes', 'ALIGN_MEAN')
    ]);

    const byDate = {};
    for (const point of reads) {
      const key = dayKey(point.endTime);
      byDate[key] = byDate[key] || { date: key, reads: 0, writes: 0, deletes: 0 };
      byDate[key].reads = point.value;
    }
    for (const point of writes) {
      const key = dayKey(point.endTime);
      byDate[key] = byDate[key] || { date: key, reads: 0, writes: 0, deletes: 0 };
      byDate[key].writes = point.value;
    }
    for (const point of deletes) {
      const key = dayKey(point.endTime);
      byDate[key] = byDate[key] || { date: key, reads: 0, writes: 0, deletes: 0 };
      byDate[key].deletes = point.value;
    }

    const history = Object.values(byDate)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7);

    const today = history[0] || { reads: 0, writes: 0, deletes: 0 };
    const storageBytes = storage[0]?.value || 0;

    return json(200, {
      projectId: PROJECT_ID,
      generatedAt: new Date().toISOString(),
      today: [
        {
          key: 'reads',
          value: today.reads,
          limit: SPARK.reads,
          valueLabel: String(today.reads),
          limitLabel: String(SPARK.reads)
        },
        {
          key: 'writes',
          value: today.writes,
          limit: SPARK.writes,
          valueLabel: String(today.writes),
          limitLabel: String(SPARK.writes)
        },
        {
          key: 'deletes',
          value: today.deletes,
          limit: SPARK.deletes,
          valueLabel: String(today.deletes),
          limitLabel: String(SPARK.deletes)
        },
        {
          key: 'storage',
          value: storageBytes,
          limit: SPARK.storageBytes,
          valueLabel: formatBytes(storageBytes),
          limitLabel: '1 GiB'
        }
      ],
      history
    });
  } catch (error) {
    console.error('firebase-usage error', error);
    return json(500, { error: error.message || 'Unexpected error' });
  }
}
