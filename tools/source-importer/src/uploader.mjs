import path from 'node:path';

export async function uploadManifestSources({ rootDir, manifest, bucketName, prefix = 'private/sources' }) {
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
  const bucket = getStorage().bucket(bucketName);
  const uploaded = [];

  for (const entry of manifest.entries) {
    const destination = `${prefix.replace(/\/$/, '')}/${entry.sha256}.pdf`;
    await bucket.upload(path.join(rootDir, entry.relativePath), {
      destination,
      resumable: false,
      metadata: {
        contentType: 'application/pdf',
        metadata: {
          sha256: entry.sha256,
          schemaVersion: entry.schemaVersion,
          contestId: entry.contestId,
          sourceVisibility: 'private-backend-only'
        }
      }
    });
    uploaded.push({ sourceId: entry.sourceId, destination });
  }

  return uploaded;
}
