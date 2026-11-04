// WP-18A: internal composition only. NOT an HTTP endpoint or a Callable.
// A later onCall boundary must verify Firebase Auth, App Check and quota BEFORE
// invoking these methods; ownerUid must never come from client JSON.
import {intakePdfFile, intakePdfHttps} from './source-pdf-intake.mjs';

const rejected = () => new Error('Private source import unavailable');
const validUid = uid => typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid);

export function createSourceImportService({draftStore, metadataAi,
  receiveFile = intakePdfFile, receiveHttps = intakePdfHttps} = {}) {
  if (typeof draftStore?.find !== 'function' || typeof draftStore?.create !== 'function' ||
      typeof metadataAi?.extract !== 'function' ||
      typeof receiveFile !== 'function' || typeof receiveHttps !== 'function') {
    throw new TypeError('Trusted PDF intake, AI and draft ports required');
  }
  async function run(ownerUid, receive) {
    if (!validUid(ownerUid)) throw rejected();
    try {
      const source = await receive();
      // The intake is the only source of SHA. Lookup prevents repeated paid AI
      // calls on an already reviewed/confirmed document for the same owner.
      const prior = await draftStore.find({ownerUid, sourceSha256: source.sha256});
      if (prior) return prior;
      const extraction = await metadataAi.extract({source});
      const {sha256, sizeBytes, mime, originKind} = source;
      return await draftStore.create({ownerUid,
        source: {sha256, sizeBytes, mime, originKind}, extraction});
    } catch {
      // No URL, provider diagnostics, file bytes or Firestore path in errors.
      throw rejected();
    }
  }
  return Object.freeze({
    importFile: ({ownerUid, bytes} = {}) => run(ownerUid, () => receiveFile(bytes)),
    importHttps: ({ownerUid, url} = {}) => run(ownerUid, () => receiveHttps(url))
  });
}
