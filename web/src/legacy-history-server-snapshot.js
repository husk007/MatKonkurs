// Legacy Firestore query results may include local pending writes even when a
// server read was requested. Validate every page BEFORE exposing its payloads.
// This is a client-side gate, not a replacement for Firestore Rules.
const MAX_QUERY_ROWS = 501; // Indexed history includes a 501st sentinel.

function refused() {
  return Object.assign(new Error('Nie udalo sie bezpiecznie potwierdzic historii. Dane lokalne pozostaja bez zmian.'), {
    code: 'history/owner-review-required'
  });
}

export function confirmedLegacyAttemptPage(snapshot, ownerUid) {
  try {
    if (typeof ownerUid !== 'string' || !ownerUid ||
        !snapshot || !Array.isArray(snapshot.docs) ||
        !Number.isSafeInteger(snapshot.size) ||
        snapshot.size !== snapshot.docs.length || snapshot.size > MAX_QUERY_ROWS ||
        snapshot.metadata?.fromCache !== false ||
        snapshot.metadata?.hasPendingWrites !== false) throw refused();

    // Preflight the entire page before accessing any document data. This
    // prevents a later pending document from contaminating an earlier read.
    const ids = new Set();
    for (const doc of snapshot.docs) {
      if (!doc || typeof doc.id !== 'string' || !doc.id ||
          doc.ref?.path !== 'attempts/' + doc.id ||
          typeof doc.data !== 'function' ||
          doc.metadata?.fromCache !== false ||
          doc.metadata?.hasPendingWrites !== false ||
          ids.has(doc.id)) throw refused();
      ids.add(doc.id);
    }

    const payloads = [];
    for (const doc of snapshot.docs) {
      const envelope = doc.data();
      if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) ||
          !Object.hasOwn(envelope, 'ownerUserId') ||
          envelope.ownerUserId !== ownerUid ||
          !Object.hasOwn(envelope, 'payload') ||
          !envelope.payload || typeof envelope.payload !== 'object' ||
          Array.isArray(envelope.payload) ||
          envelope.payload.attemptId !== doc.id ||
          typeof envelope.payload.studentId !== 'string' ||
          !envelope.payload.studentId) throw refused();
      payloads.push(envelope.payload);
    }
    return payloads;
  } catch {
    // Firestore SDK errors and hostile accessors must not reveal identities,
    // file paths or raw data to the UI.
    throw refused();
  }
}
