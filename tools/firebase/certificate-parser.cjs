'use strict';
const fs = require('node:fs');

// Parse only APK signing CERTIFICATES. Public-key digests and Source Stamp
// certificates are different identities and must never be registered instead.
function parseSigningCertificate(report) {
  const records = new Map();
  for (const line of report.split(/\r?\n/)) {
    const match = line.trim().match(/^(Signer(?: #[1-9][0-9]*| \(minSdkVersion=.*\))) certificate (SHA-1|SHA-256) digest:\s*(.*?)\s*$/);
    if (!match) continue;
    const [, signer, kind, value] = match;
    const length = kind === 'SHA-1' ? 40 : 64;
    // Accept either contiguous hex or complete colon-separated bytes.
    if (!new RegExp('^(?:[a-fA-F0-9]{' + length + '}|(?:[a-fA-F0-9]{2}:){' + (length / 2 - 1) + '}[a-fA-F0-9]{2})$').test(value)) {
      throw new Error('Niepoprawny odcisk certyfikatu ' + kind + '.');
    }
    const normalized = value.replace(/:/g, '').toUpperCase().match(/../g).join(':');
    const record = records.get(signer) || {};
    if (record[kind] && record[kind] !== normalized) {
      throw new Error('Sprzeczne odciski dla tego samego podpisujacego.');
    }
    record[kind] = normalized;
    records.set(signer, record);
  }
  if (records.size === 0) {
    throw new Error('Nie rozpoznano certyfikatu APK. Sprawdz MatKonkurs-certyfikat.txt.');
  }
  for (const record of records.values()) {
    if (!record['SHA-1'] || !record['SHA-256']) {
      throw new Error('Niepelna para SHA-1 / SHA-256. Nie rejestruje certyfikatu.');
    }
  }
  const distinct = new Map([...records.values()].map(record => [record['SHA-256'] + '/' + record['SHA-1'], record]));
  if (distinct.size !== 1 || [...records.keys()].some(name => /^Signer #[2-9][0-9]*$|^Signer #1[0-9]+$/.test(name))) {
    throw new Error('Wiele certyfikatow lub rotacja klucza. Wymagana reczna weryfikacja; niczego nie zarejestrowano.');
  }
  return [...distinct.values()][0];
}
module.exports = { parseSigningCertificate };
if (require.main === module) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: certificate-parser.cjs report.txt hashes.json');
    const hashes = parseSigningCertificate(fs.readFileSync(process.argv[2], 'utf8'));
    fs.writeFileSync(process.argv[3], JSON.stringify(hashes), { mode: 0o600 });
    for (const kind of ['SHA-1', 'SHA-256']) console.log(kind + ': ' + hashes[kind]);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
