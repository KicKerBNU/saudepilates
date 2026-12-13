import { connectLambda, getStore } from '@netlify/blobs';

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || 'saudepilates-170df';
const WEB_API_KEY = process.env.VITE_FIREBASE_API_KEY || '';
const MAX_BYTES = 4 * 1024 * 1024;
const STORE_NAME = 'anamnesis-attachments';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS'
};

function json(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors },
    body: JSON.stringify(body)
  };
}

function firestoreFields(doc) {
  const fields = doc?.fields || {};
  const out = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value.stringValue != null) out[key] = value.stringValue;
    else if (value.booleanValue != null) out[key] = value.booleanValue;
    else if (value.integerValue != null) out[key] = Number(value.integerValue);
    else if (value.doubleValue != null) out[key] = value.doubleValue;
  }
  return out;
}

async function verifyIdToken(idToken) {
  if (!WEB_API_KEY) throw new Error('VITE_FIREBASE_API_KEY is not configured');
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
  return { uid: user.localId, email: user.email || null, idToken };
}

async function readDoc(path, idToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${path}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore read failed (${res.status})`);
  return firestoreFields(await res.json());
}

function canUseAnamnesis(profile) {
  if (!profile) return false;
  if (profile.superAdmin === true) return true;
  return profile.role === 'admin' || profile.role === 'professor';
}

function effectiveCompanyId(profile) {
  return profile?.companyId || null;
}

async function assertAnamnesisAccess(anamnesisId, auth) {
  const profile = await readDoc(`users/${auth.uid}`, auth.idToken);
  if (!canUseAnamnesis(profile)) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
  const anamnesis = await readDoc(`anamnesis/${anamnesisId}`, auth.idToken);
  if (!anamnesis) {
    const err = new Error('Anamnesis not found');
    err.statusCode = 404;
    throw err;
  }
  if (profile.superAdmin !== true && anamnesis.companyId !== effectiveCompanyId(profile)) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
  return { profile, anamnesis };
}

function attachmentKind(contentType) {
  if (String(contentType || '').startsWith('image/')) return 'image';
  if (contentType === 'application/pdf') return 'pdf';
  return 'other';
}

function safeFileName(name) {
  return String(name || 'file')
    .replace(/[^\w.\-()+ ]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 120);
}

function getBearer(event) {
  const header = event.headers.authorization || event.headers.Authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

function blobKey(companyId, anamnesisId, attachmentId) {
  return `${companyId}/${anamnesisId}/${attachmentId}`;
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors, body: '' };
  }

  try {
    // Classic (Lambda-compatible) functions need this before getStore.
    connectLambda(event);

    const idToken = getBearer(event);
    if (!idToken) return json(401, { error: 'Missing Authorization bearer token' });
    const auth = await verifyIdToken(idToken);
    const store = getStore(STORE_NAME);

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const anamnesisId = String(body.anamnesisId || '').trim();
      const studentId = body.studentId ? String(body.studentId) : null;
      const fileName = String(body.fileName || 'file').slice(0, 180);
      const contentType = String(body.contentType || 'application/octet-stream');
      const dataBase64 = body.dataBase64;
      if (!anamnesisId || !dataBase64) {
        return json(400, { error: 'anamnesisId and dataBase64 are required' });
      }
      if (!contentType.startsWith('image/') && contentType !== 'application/pdf') {
        return json(400, { error: 'FILE_TYPE_NOT_ALLOWED' });
      }

      const { profile, anamnesis } = await assertAnamnesisAccess(anamnesisId, auth);
      const companyId = anamnesis.companyId || effectiveCompanyId(profile);
      if (!companyId) return json(400, { error: 'Company not found' });

      const buffer = Buffer.from(dataBase64, 'base64');
      if (!buffer.length) return json(400, { error: 'Empty file' });
      if (buffer.length > MAX_BYTES) return json(400, { error: 'FILE_TOO_LARGE' });

      const attachmentId = crypto.randomUUID().replace(/-/g, '');
      const key = blobKey(companyId, anamnesisId, attachmentId);
      await store.set(key, buffer, {
        metadata: {
          companyId,
          anamnesisId,
          attachmentId,
          studentId: studentId || anamnesis.studentId || '',
          name: safeFileName(fileName),
          contentType,
          uploadedBy: auth.uid,
          uploadedAt: new Date().toISOString()
        }
      });

      return json(200, {
        id: attachmentId,
        companyId,
        studentId: studentId || anamnesis.studentId || null,
        anamnesisId,
        name: fileName,
        contentType,
        size: buffer.length,
        blobKey: key,
        provider: 'netlify-blobs',
        kind: attachmentKind(contentType),
        uploadedBy: auth.uid,
        uploadedAt: new Date().toISOString()
      });
    }

    if (event.httpMethod === 'GET') {
      const anamnesisId = String(event.queryStringParameters?.anamnesisId || '').trim();
      const attachmentId = String(event.queryStringParameters?.attachmentId || '').trim();
      if (!anamnesisId || !attachmentId) {
        return json(400, { error: 'anamnesisId and attachmentId are required' });
      }
      const { profile, anamnesis } = await assertAnamnesisAccess(anamnesisId, auth);
      const companyId = anamnesis.companyId || effectiveCompanyId(profile);
      const key = blobKey(companyId, anamnesisId, attachmentId);
      const entry = await store.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!entry?.data) return json(404, { error: 'Attachment not found' });

      const contentType = entry.metadata?.contentType || 'application/octet-stream';
      const fileName = entry.metadata?.name || 'file';
      const buf = Buffer.from(entry.data);
      return {
        statusCode: 200,
        headers: {
          ...cors,
          'Content-Type': contentType,
          'Content-Disposition': `inline; filename="${safeFileName(fileName)}"`,
          'Cache-Control': 'private, max-age=60'
        },
        isBase64Encoded: true,
        body: buf.toString('base64')
      };
    }

    if (event.httpMethod === 'DELETE') {
      const body = JSON.parse(event.body || '{}');
      const anamnesisId = String(body.anamnesisId || '').trim();
      const attachmentId = String(body.attachmentId || '').trim();
      const existingKey = body.blobKey ? String(body.blobKey) : '';
      if (!anamnesisId || !attachmentId) {
        return json(400, { error: 'anamnesisId and attachmentId are required' });
      }
      const { profile, anamnesis } = await assertAnamnesisAccess(anamnesisId, auth);
      const companyId = anamnesis.companyId || effectiveCompanyId(profile);
      const key = existingKey || blobKey(companyId, anamnesisId, attachmentId);
      try {
        await store.delete(key);
      } catch {
        /* ignore missing */
      }
      return json(200, { ok: true });
    }

    return json(405, { error: 'Method not allowed' });
  } catch (error) {
    console.error('anamnesis-attachment error', error);
    const status = error.statusCode || 500;
    return json(status, { error: error.message || 'Unexpected error' });
  }
}
