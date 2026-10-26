## WP-07 — npm environment outside the repository (2026-10-27)

After root and backend lockfile checks, the full acceptance procedure
invokes a separate `tools/npm-execution-guard.mjs` gate before `npm ci`
in either package. It fails closed on any `npm_config_*` override,
nonempty Node code/TLS overrides or default user/global npmrc files.
It does not print values, read config file contents or mutate the host.
A reviewed lockfile cannot compensate for a different registry, script
shell or TLS configuration. Existing root/backend `.npmrc` checks stay
unchanged.

The new guard and updated two runner suites passed **24/24** focused
Node 22.16.0 tests and six syntax checks on locally reconstructed
SHA-matched files. The inherited `NODE_EXTRA_CA_CERTS` was detected;
a sanitized CLI smoke passed. Not tested: full repository checkout,
`npm ci`, real tarballs, Firebase Admin/Rules Emulator or live APIs.
Additional default/system npm paths, proxy settings, executable origin
and OS trust store require operator review. WP-07 remains PARTIAL.

---

## WP-07 — reject root npm lock links and bundled-source markers (2026-10-26)

**WP-07: PARTIAL.** The root npm lock v3 preflight now refuses `link`,
`inBundle` or `bundled` flags anywhere in `packages`, including the root
record, even when `resolved` points to a canonical npm tarball and `integrity`
contains a SHA-512 field. These markers may affect how npm materializes
dependencies; trusted review is required instead of treating their tarball
metadata as proof of registry-only installation.

On the exact main validator, all three markers were incorrectly accepted.
After the change, 12 synthetic true/false mutation cases were rejected in
isolated JavaScript V8; the actual reviewed root lock (762 package entries)
still passed. The new `node:test` regression is committed but has **not**
been run natively on a full checkout. No `npm ci`, Firebase Emulator,
backend package-lock generation, or live/manual checks were performed;
Actions were deliberately skipped. No package versions, Firebase rules,
contracts, private Sources, secrets or Android data were changed.
**NEXT:** full checkout offline matrix, trusted backend lockfile audit,
controlled root/backend `npm ci` and Firebase Emulator plus manual gates.

---

## Root transitive dependency selector guard (2026-10-26)

The root `package-lock.json` preflight validates dependency *declarations* as
well as canonical tarball URLs. Every `dependencies`, `optionalDependencies`
and `peerDependencies` key must be a bounded npm registry package name; the
selector must be a bounded registry version/range/tag, or an explicit
`npm:package@range` alias whose target also uses a registry selector.
The guard rejects local paths, `file:`, `link:`, `workspace:`, Git,
untrusted URLs, malformed names and nested aliases. This mirrors the
registry-only backend policy without rejecting the four existing legitimate
npm aliases in the root lockfile.

Validation performed: the actual checked-in root lock has **762 packages
and 1396 transitive selectors** (1392 ordinary, four aliases), accepted by
the updated logic in isolated V8. Fourteen comparative probes confirmed
that 12 formerly accepted invalid declarations now fail closed while
two legitimate forms remain accepted. Additional committed `node:test`
regressions have **not been run natively on the full checkout**.
No `npm ci`, full test matrix, Firebase emulator or live SDK/cloud
validation was performed. The backend lockfile remains missing and needs
trusted generation and review. No dependency, lockfile, Firebase,
contract, Room, private Sources or secret changes. GitHub Actions skipped.

---

# WP-07 — root npm install surface (PARTIAL)

The root npm installation is used for Firestore Security Rules tests and the Firebase emulator CLI. A reviewed `package-lock.json` must not be bypassed by another npm resolution input during `npm ci`.

## Local, dependency-free preflight

From the repository root, on a full checkout:

```sh
node tools/check-root-install-surface.mjs
node --test tools/check-root-install-surface.test.mjs
```

The preflight requires `package.json` and `package-lock.json` v3 to identify `matkonkurs-firestore-tests`; checks that direct root `devDependencies` are exactly pinned and agree with the lock root and installed package entries; rejects unreviewed direct dependency groups, workspace/override/extension resolution policies, and root npm lifecycle scripts; and rejects `npm-shrinkwrap.json` and root `.npmrc` that could change the reviewed install graph or registry. It does not delete, rewrite or generate lockfiles. An intentional change of the install policy needs a separate review, not a disabled gate.

The full WP-07 acceptance runner invokes this preflight **after the existing backend lockfile gate and before root `npm ci`**. The offline regression runner retains six logical suites; its final suite also runs the root-preflight and local-acceptance-runner tests.

## Limits and outstanding evidence

This is only structural verification. It does not authenticate tarballs, validate transitive integrity, scripts, user-level/environment npm configuration, vulnerabilities, actual npm installation, Firebase Admin SDK/Firestore emulator behavior, or production Auth/App Check/Vertex access. The existing separate backend lockfile audit remains required. No secret, private Sources/PDF, real Firebase project, data schema, client or Room migration is touched.

Executed on a SHA-matched local reconstruction of six changed tool files using Node.js 22.16.0: `node --test tools/check-root-install-surface.test.mjs tools/verify-wp07-local.test.mjs tools/run-offline-tests.test.mjs` — **19/19 PASS**; `node --check` on all six changed `.mjs` files — **6/6 PASS**. These cover synthetic fixtures and child Node processes, **not** the complete checkout. Full `node tools/verify-wp07-local.mjs --offline`, root or backend `npm ci`, Firebase Emulator, live SDK/Vertex, Android/WWW and production deployment have **not** run.

Missing: a trusted, reviewed `backend/package-lock.json`, trustworthy npm registry access, full native offline+SDK+emulator acceptance, IAM/billing/TTL/monitoring/Auth/App Check/Vertex, latency/cost and client tests. GitHub Actions intentionally skipped due account quota. WP-07 stays **PARTIAL**; do not mark DONE without the actual acceptance evidence.

NEXT: run the complete offline matrix on a full checkout, then produce and review the backend lockfile from a trusted registry, perform both root/backend preflights and `npm ci`, emulator acceptance and explicit manual production checks.

## Root registry provenance extension (2026-10-26)

The root preflight also examines **all 762 installed package entries** in the
current npm lock v3. Each install path and package identity must be valid, the
resolved URL must exactly match its versioned registry.npmjs.org tarball and
its integrity metadata must be a complete sha512 digest. Four actual npm
aliases used by Firebase tooling are supported only when their alias to real
package mapping is declared in lock dependencies. Nested paths, undeclared
aliases and non-registry tarballs fail closed.

The full current root package-lock was checked by the GitHub connector: all
762 entries passed. Seven focused isolated JavaScript V8 scenarios passed,
including forged host/URL, missing digest, traversal and alias mutation.
The committed Node regressions still require native execution on a full
checkout. This structural metadata check is **not** a verification of actual
package bytes, trusted registry reachability or complete npm installation.
The backend lockfile, npm ci, emulator and cloud/manual acceptance gates are
still outstanding. GitHub Actions intentionally skipped.


**Dodatkowa weryfikacja natywna:** lokalnie odtworzono dokladnie dwa
zmienione pliki o Git blob SHA `c1f6935045ab0e1462817b33db344a2c05247978`
i `dd7308930b2b5c98c7462d0c240ac7ba58eae8d2`.
Node.js 22.16.0: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` **2/2 PASS**. Testy korzystaly z
syntetycznych fixture'ow, nie z pelnego checkoutu projektu, SDK ani
Firebase Emulator.
