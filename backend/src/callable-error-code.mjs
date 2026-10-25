// Only a known error code may change the HTTP classification. SDK errors
// may expose throwing accessors or revoked Proxy traps: never let inspecting
// their metadata bypass the Callable's sanitized HttpsError boundary.
export function isInvalidArgumentFailure(error) {
  try {
    return error !== null && typeof error === 'object' &&
      error.code === 'invalid-argument';
  } catch {
    return false;
  }
}
