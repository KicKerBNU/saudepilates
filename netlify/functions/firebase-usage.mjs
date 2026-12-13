import { GoogleAuth } from 'google-auth-library';

/**
 * Optional helper: Auth account count only (Spark-safe, no Cloud Monitoring).
 * Primary usage UI reads daily snapshots from Firestore `firebaseUsageDaily`.
 */
const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'saudepilates-170df';
const WEB_API_KEY = process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_WEB_API_KEY || '';
const CONSOLE_AUTH = `https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`;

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
    if (!parsed?.client_email || !parsed?.private_key) return null;
    return parsed;
  } catch {
    return null;
  }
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
  if (!res.ok) throw new Error('Invalid auth token');
  const data = await res.json();
  const user = (data.users || [])[0];
  if (!user?.localId) throw new Error('Invalid auth token');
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

async function countAuthUsers(accessToken) {
  let total = 0;
  let nextPageToken;
  do {
    const res = await fetch('https://www.googleapis.com/identitytoolkit/v3/relyingparty/downloadAccount', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        targetProjectId: PROJECT_ID,
        maxResults: 1000,
        ...(nextPageToken ? { nextPageToken } : {})
      })
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Auth count failed: ${text.slice(0, 180)}`);
    }
    const data = await res.json();
    total += (data.users || []).length;
    nextPageToken = data.nextPageToken || null;
  } while (nextPageToken);
  return total;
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
      error: 'FIREBASE_SERVICE_ACCOUNT_JSON is not configured (full service account JSON required)'
    });
  }

  try {
    const user = await verifyIdToken(idToken);
    const authClient = new GoogleAuth({
      credentials: serviceAccount,
      scopes: [
        'https://www.googleapis.com/auth/cloud-platform',
        'https://www.googleapis.com/auth/datastore',
        'https://www.googleapis.com/auth/identitytoolkit',
        'https://www.googleapis.com/auth/firebase'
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

    const authAccounts = await countAuthUsers(accessToken);
    return json(200, {
      projectId: PROJECT_ID,
      generatedAt: new Date().toISOString(),
      mode: 'auth-only',
      rows: [
        {
          key: 'authAccounts',
          source: 'live',
          value: authAccounts,
          valueLabel: String(authAccounts),
          limit: 50000,
          limitLabel: '50.000 MAU',
          consoleUrl: CONSOLE_AUTH
        }
      ]
    });
  } catch (error) {
    console.error('firebase-usage error', error);
    return json(500, { error: error.message || 'Unexpected error' });
  }
}
