export const SOURCE_INDEX_SCHEMA_VERSION = '1.0';

const METADATA_FIELDS = [
  'contestId',
  'season',
  'year',
  'grade',
  'level',
  'stage',
  'documentType',
  'sizeBytes',
  'mime',
  'schemaVersion'
];

function metadataOf(entry) {
  return Object.fromEntries(METADATA_FIELDS.map((field) => [field, entry[field] ?? null]));
}

function distinctValues(entries, field) {
  const values = entries.map((entry) => entry[field] ?? null);
  const encoded = new Map(values.map((value) => [JSON.stringify(value), value]));
  return [...encoded.values()];
}

function conflictFields(entries) {
  return METADATA_FIELDS.flatMap((field) => {
    const values = distinctValues(entries, field);
    return values.length > 1 ? [{ field, values }] : [];
  });
}

export function buildSourceIndex(manifest, { now = () => new Date() } = {}) {
  const groups = new Map();

  for (const entry of manifest?.entries ?? []) {
    if (!groups.has(entry.sha256)) groups.set(entry.sha256, []);
    groups.get(entry.sha256).push(entry);
  }

  const documents = [];
  const conflicts = [];

  for (const [sha256, entries] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const occurrences = [...new Set(entries.map((entry) => entry.relativePath))].sort((a, b) => a.localeCompare(b, 'pl'));
    const fields = conflictFields(entries);
    const metadataStatus = fields.length === 0 ? 'verified' : 'conflict';

    documents.push({
      documentId: sha256,
      sha256,
      metadataStatus,
      metadata: metadataOf(entries[0]),
      occurrences
    });

    if (fields.length > 0) {
      conflicts.push({
        documentId: sha256,
        sha256,
        occurrences,
        fields
      });
    }
  }

  return {
    schemaVersion: SOURCE_INDEX_SCHEMA_VERSION,
    generatedAt: now().toISOString(),
    documents,
    conflicts,
    summary: {
      inputEntries: manifest?.entries?.length ?? 0,
      canonicalDocuments: documents.length,
      duplicatesCollapsed: Math.max(0, (manifest?.entries?.length ?? 0) - documents.length),
      conflictCount: conflicts.length
    }
  };
}

export function validateSourceIndex(index) {
  const problems = [];
  if (index?.schemaVersion !== SOURCE_INDEX_SCHEMA_VERSION) problems.push('schemaVersion must be 1.0');
  if (!Array.isArray(index?.documents)) problems.push('documents must be an array');
  if (!Array.isArray(index?.conflicts)) problems.push('conflicts must be an array');

  const ids = new Set();
  for (const [position, document] of (index?.documents ?? []).entries()) {
    const prefix = `documents[${position}]`;
    if (!/^[a-f0-9]{64}$/.test(document.documentId ?? '')) problems.push(`${prefix}.documentId invalid`);
    if (document.documentId !== document.sha256) problems.push(`${prefix}.documentId must equal sha256`);
    if (ids.has(document.documentId)) problems.push(`${prefix}.documentId duplicate`);
    ids.add(document.documentId);
    if (!['verified', 'conflict'].includes(document.metadataStatus)) problems.push(`${prefix}.metadataStatus invalid`);
    if (!Array.isArray(document.occurrences) || document.occurrences.length === 0) problems.push(`${prefix}.occurrences required`);
    if (document.metadata?.mime !== 'application/pdf') problems.push(`${prefix}.metadata.mime must be application/pdf`);
    if (document.metadata?.schemaVersion !== '1.0') problems.push(`${prefix}.metadata.schemaVersion invalid`);
  }

  return problems;
}
