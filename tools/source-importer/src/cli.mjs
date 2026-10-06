#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { scanSourceTree, validateManifest } from './scanner.mjs';
import { uploadManifestSources } from './uploader.mjs';

function usage() {
  return `Usage:
  node src/cli.mjs <sources-dir> [--output <manifest.json>] [--dry-run]
  node src/cli.mjs <sources-dir> --upload --bucket <bucket-name> [--prefix private/sources] [--output <manifest.json>]

Notes:
  --dry-run is the default and never writes to Firebase/Storage.
  --upload requires Application Default Credentials and the optional firebase-admin dependency.
  Unknown files are reported and never assigned guessed metadata.`;
}

function parseArgs(argv) {
  const args = [...argv];
  const rootDir = args.shift();
  if (!rootDir || rootDir === '--help' || rootDir === '-h') return { help: true };

  const options = {
    rootDir: path.resolve(rootDir),
    output: null,
    upload: false,
    bucketName: process.env.SOURCE_IMPORT_BUCKET ?? null,
    prefix: 'private/sources'
  };

  while (args.length > 0) {
    const token = args.shift();
    if (token === '--dry-run') continue;
    if (token === '--upload') { options.upload = true; continue; }
    if (token === '--output') { options.output = args.shift() ?? null; continue; }
    if (token === '--bucket') { options.bucketName = args.shift() ?? null; continue; }
    if (token === '--prefix') { options.prefix = args.shift() ?? options.prefix; continue; }
    throw new Error(`Unknown argument: ${token}`);
  }
  return options;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.error(usage());
    process.exitCode = 2;
    return;
  }

  if (options.help) {
    console.log(usage());
    return;
  }

  const manifest = await scanSourceTree(options.rootDir);
  const problems = validateManifest(manifest);
  if (problems.length > 0) {
    throw new Error(`Manifest validation failed:\n- ${problems.join('\n- ')}`);
  }

  if (options.output) {
    const outputPath = path.resolve(options.output);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  let uploadResult = [];
  if (options.upload) {
    uploadResult = await uploadManifestSources({
      rootDir: options.rootDir,
      manifest,
      bucketName: options.bucketName,
      prefix: options.prefix
    });
  }

  console.log(JSON.stringify({
    mode: options.upload ? 'upload' : 'dry-run',
    output: options.output ? path.resolve(options.output) : null,
    summary: manifest.summary,
    unknownFiles: manifest.unknownFiles,
    uploaded: uploadResult
  }, null, 2));

  if (manifest.unknownFiles.length > 0) process.exitCode = 3;
}

main().catch((error) => {
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
});
