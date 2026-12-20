import fs from 'fs';
import path from 'path';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
export const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
};

const DB_ID = firebaseConfig.firestoreDatabaseId || '(default)';
export const DOCS_ROOT_NAME = `projects/${firebaseConfig.projectId}/databases/${DB_ID}/documents`;
const BASE_URL = `https://firestore.googleapis.com/v1/${DOCS_ROOT_NAME}`;

export interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

export interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export interface FieldTransform {
  fieldPath: string;
  setToServerValue?: 'REQUEST_TIME';
  increment?: FirestoreValue;
}

export interface WriteOperation {
  update?: {
    name: string;
    fields: Record<string, FirestoreValue>;
  };
  updateMask?: {
    fieldPaths: string[];
  };
  delete?: string;
  currentDocument?: {
    exists: boolean;
  };
  updateTransforms?: FieldTransform[];
}

export function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.map((item) => toFirestoreValue(item)),
      },
    };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export function toFirestoreFields(obj: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return fields;
}

export function fromFirestoreValue(val: FirestoreValue): unknown {
  if ('stringValue' in val) return val.stringValue ?? '';
  if ('integerValue' in val) return Number(val.integerValue ?? 0);
  if ('doubleValue' in val) return Number(val.doubleValue ?? 0);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return val.timestampValue ?? '';
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values ?? []).map((item) => fromFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue?.fields ?? {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

export function fromFirestoreDoc<T>(doc: FirestoreDocument): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = fromFirestoreValue(v);
  }
  if (!out.id && doc.name) {
    const parts = doc.name.split('/');
    out.id = parts[parts.length - 1];
  }
  return out as T;
}

export class FirestoreRestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function buildHeaders(idToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  return headers;
}

async function parseErrorResponse(res: Response): Promise<FirestoreRestError> {
  let msg = `Database request failed (${res.status})`;
  try {
    const body = (await res.json()) as { error?: { message?: string } } | Array<{ error?: { message?: string } }>;
    if (Array.isArray(body) && body[0]?.error?.message) {
      msg = body[0].error.message;
    } else if (!Array.isArray(body) && body?.error?.message) {
      msg = body.error.message;
    }
  } catch {
    // ignore JSON parse error
  }
  return new FirestoreRestError(res.status, msg);
}

export async function getFirestoreDoc<T>(docPath: string, idToken?: string): Promise<T | null> {
  const cleanPath = docPath.replace(/^\/+/, '');
  const url = `${BASE_URL}/${cleanPath}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(idToken),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const doc = (await res.json()) as FirestoreDocument;
  return fromFirestoreDoc<T>(doc);
}

export async function runFirestoreQuery<T>(
  structuredQuery: Record<string, unknown>,
  parentSubpath = '',
  idToken?: string,
): Promise<T[]> {
  const parentPrefix = parentSubpath ? `${BASE_URL}/${parentSubpath.replace(/^\/+/, '')}` : BASE_URL;
  const url = `${parentPrefix}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const rows = (await res.json()) as Array<{ document?: FirestoreDocument }>;
  const results: T[] = [];
  for (const row of rows) {
    if (row.document) {
      results.push(fromFirestoreDoc<T>(row.document));
    }
  }
  return results;
}

export async function commitFirestoreWrites(writes: WriteOperation[], idToken: string): Promise<void> {
  const url = `${BASE_URL}:commit?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ writes }),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export function docResourceName(docPath: string): string {
  return `${DOCS_ROOT_NAME}/${docPath.replace(/^\/+/, '')}`;
}
