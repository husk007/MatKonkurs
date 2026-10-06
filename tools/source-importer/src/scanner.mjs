import { createHash } from 'node:crypto';
import { opendir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { recognizeSourcePath } from './recognizer.mjs';

export const MANIFEST_SCHEMA_VERSION = '1.0';
const PDF_MAGIC = Buffer.from('%PDF-');

async function* walk(rootDir, currentDir = rootDir) {
  const dir = await opendir(currentDir);
  for await (const entry of dir) {
    const absolutePath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(rootDir, absolutePath);
    } else if (entry.isFile()) {
      yield {
        absolutePath,
        relativePath: path.relative(rootDir, absolutePath).split(path.sep).join('/')
      };
    }
  }
}

async function inspectFile(absolutePath) {
  const [info, bytes] = await Promise.all([stat(absolutePath), readFile(absolutePath)]);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const looksLikePdf = bytes.length >= PDF_MAGIC.length && bytes.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
  return {
    sizeBytes: info.size,
    sha256,
    mime: looksLikePdf ? 'application/pdf' : 'application/octet-stream',
    isPdf: looksLikePdf
  };
}

function summarize(entries, unknownFiles) {
  const byContest = {};
  for (const entry of entries) {
    byContest[entry.contestId] = (byContest[entry.contestId] ?? 0) + 1;
  }
  return {
    fileCount: entries.length,
    unknownCount: unknownFiles.length,
    contestsPresent: Object.keys(byContest).sort(),
    byContest
  };
}

export async function scanSourceTree(rootDir, { now = () => new Date() } = {}) {
  const entries = [];
  const unknownFiles = [];

  for await (const file of walk(rootDir)) {
    const inspected = await inspectFile(file.absolutePath);
    const recognized = recognizeSourcePath(file.relativePath);

    if (!inspected.isPdf) {
      unknownFiles.push({
        relativePath: file.relativePath,
        reason: 'not_pdf',
        sizeBytes: inspected.sizeBytes,
        mime: inspected.mime,
        sha256: inspected.sha256
      });
      continue;
    }

    if (!recognized.recognized) {
      unknownFiles.push({
        relativePath: file.relativePath,
        reason: 'unrecognized_metadata',
        sizeBytes: inspected.sizeBytes,
        mime: inspected.mime,
        sha256: inspected.sha256,
        recognition: recognized.recognition
      });
      continue;
    }

    entries.push({
      sourceId: inspected.sha256,
      relativePath: file.relativePath,
      contestId: recognized.contestId,
      season: recognized.season,
      year: recognized.year,
      grade: recognized.grade,
      level: recognized.level,
      stage: recognized.stage,
      documentType: recognized.documentType,
      sizeBytes: inspected.sizeBytes,
      mime: inspected.mime,
      sha256: inspected.sha256,
      schemaVersion: MANIFEST_SCHEMA_VERSION
    });
  }

  entries.sort((a, b) => a.relativePath.localeCompare(b.relativePath, 'pl'));
  unknownFiles.sort((a, b) => a.relativePath.localeCompare(b.relativePath, 'pl'));

  return {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    generatedAt: now().toISOString(),
    rootLabel: path.basename(path.resolve(rootDir)),
    entries,
    unknownFiles,
    summary: summarize(entries, unknownFiles)
  };
}

export function validateManifest(manifest) {
  const problems = [];
  if (manifest?.schemaVersion !== MANIFEST_SCHEMA_VERSION) problems.push('schemaVersion must be 1.0');
  if (!Array.isArray(manifest?.entries)) problems.push('entries must be an array');
  if (!Array.isArray(manifest?.unknownFiles)) problems.push('unknownFiles must be an array');

  const seen = new Set();
  for (const [index, entry] of (manifest?.entries ?? []).entries()) {
    const prefix = `entries[${index}]`;
    if (!/^[a-f0-9]{64}$/.test(entry.sha256 ?? '')) problems.push(`${prefix}.sha256 invalid`);
    if (entry.sourceId !== entry.sha256) problems.push(`${prefix}.sourceId must equal sha256`);
    if (entry.mime !== 'application/pdf') problems.push(`${prefix}.mime must be application/pdf`);
    if (!entry.contestId) problems.push(`${prefix}.contestId required`);
    if (!entry.documentType) problems.push(`${prefix}.documentType required`);
    if (entry.schemaVersion !== MANIFEST_SCHEMA_VERSION) problems.push(`${prefix}.schemaVersion invalid`);
    if (seen.has(entry.sha256)) problems.push(`${prefix}.sha256 duplicate`);
    seen.add(entry.sha256);
  }
  return problems;
}
