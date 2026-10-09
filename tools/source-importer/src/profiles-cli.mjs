#!/usr/bin/env node
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { buildReferenceProfiles } from './profile-builder.mjs';

async function main(args) {
  if (args.length !== 4 || args[2] !== '--output' || !args[3]) {
    console.error('Usage: node src/profiles-cli.mjs <private-manifest-or-index.json> <private-abstract-evidence.json> --output <profiles.json>');
    process.exitCode = 2;
    return;
  }
  const [source, evidence] = await Promise.all(args.slice(0, 2).map(async (file) => JSON.parse(await readFile(file, 'utf8'))));
  const result = buildReferenceProfiles(source, evidence);
  const output = path.resolve(args[3]);
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ output, ...result.summary }));
  if (result.summary.manualReview > 0) process.exitCode = 3;
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
