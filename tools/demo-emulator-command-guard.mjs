// Prevent a demo-only acceptance run from invoking a different Firebase
// project, downloading a CLI, expanding the emulator set or running an
// unreviewed subprocess. This checks the actual invocation, not only env.
const PROJECT_SCRIPTS = Object.freeze({
  'demo-matkonkurs-backend': 'npm --prefix backend run test:firestore-emulator',
  'demo-matkonkurs-rules': 'npm run test:firestore'
});

export function assertDemoEmulatorCommand({command, args, project} = {}) {
  const expectedScript = Object.hasOwn(PROJECT_SCRIPTS, project)
    ? PROJECT_SCRIPTS[project] : null;
  if (!expectedScript || command !== 'npx' || !Array.isArray(args) ||
      args.length !== 8 ||
      args[0] !== '--no-install' || args[1] !== 'firebase' ||
      args[2] !== 'emulators:exec' || args[3] !== '--only' ||
      args[4] !== 'firestore' || args[5] !== '--project' ||
      args[6] !== project || args[7] !== expectedScript) {
    // Never echo argv: it may contain private tokens or configuration.
    throw new Error('Unreviewed Firebase emulator command or non-demo project');
  }
  return true;
}
