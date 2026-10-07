import path from 'node:path';
import { buildSourceIndex } from './indexer.mjs';

export function buildCanonicalUploadPlan({ rootDir, sourceIndex, prefix = 'private/sources' }) {
  const uploads = [];
  const skippedConflicts = [];

  for (const document of sourceIndex.documents ?? []) {
    if (document.metadataStatus !== 'verified') {
      skippedConflicts.push({
        documentId: document.documentId,
        reason: 'metadata_conflict'
      });
      continue;
    }

    const relativePath = document.occurrences?.[0];
    if (!relativePath) {
      skippedConflicts.push({
        documentId: document.documentId,
        reason: 'missing_occurrence'
      });
      continue;
    }

    uploads.push({
      documentId: document.documentId,
      sha256: document.sha256,
      sourcePath: path.join(rootDir, ...relativePath.split('/')),
      destination: `${prefix.replace(/\/$/, '')}/${document.documentId}.pdf`,
      metadata: document.metadata
    });
  }

  return { uploads, skippedConflicts };
}

async function getPrivateBucket(bucketName) {
  if (!bucketName) throw new Error('Private Storage upload requires --bucket or SOURCE_IMPORT_BUCKET.');

  let initializeApp;
  let applicationDefault;
  let getApps;
  let getStorage;
  try {
    ({ initializeApp, applicationDefault, getApps } = await import('firebase-admin/app'));
    ({ getStorage } = await import('firebase-admin/storage'));
  } catch {
    throw new Error('Upload requires optional dependency firebase-admin. Run npm install in tools/source-importer first.');
  }

  if (getApps().length === 0) {
    initializeApp({ credential: applicationDefault(), storageBucket: bucketName });
  }
  return getStorage().bucket(bucketName);
}

export async function uploadIndexedSources({ rootDir, sourceIndex, bucketName, prefix = 'private/sources' }) {
  const bucket = await getPrivateBucket(bucketName);
  const plan = buildCanonicalUploadPlan({ rootDir, sourceIndex, prefix });
  const uploaded = [];
  const skippedExisting = [];

  for (const item of plan.uploads) {
    const target = bucket.file(item.destination);
    const [exists] = await target.exists();
    if (exists) {
      skippedExisting.push({ documentId: item.documentId, destination: item.destination });
      continue;
    }

    await bucket.upload(item.sourcePath, {
      destination: item.destination,
      resumable: false,
      metadata: {
        contentType: 'application/pdf',
        metadata: {
          sha256: item.sha256,
          schemaVersion: item.metadata.schemaVersion,
          contestId: item.metadata.contestId,
          sourceVisibility: 'private-backend-only'
        }
      }
    });
    uploaded.push({ documentId: item.documentId, destination: item.destination });
  }

  return {
    uploaded,
    skippedExisting,
    skippedConflicts: plan.skippedConflicts
  };
}

export async function uploadManifestSources({ rootDir, manifest, bucketName, prefix = 'private/sources' }) {
  return uploadIndexedSources({
    rootDir,
    sourceIndex: buildSourceIndex(manifest),
    bucketName,
    prefix
  });
}
