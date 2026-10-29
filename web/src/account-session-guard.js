// Firebase responses can resolve after sign-out or account switching. Fence
// each account-scoped operation before and after awaited SDK work. Comparing
// the original user object also rejects sign-out/re-login with the same uid.
export function createAccountFence(expectedUser, currentUser) {
  return () => {
    let active;
    try { active = currentUser(); } catch { active = null; }
    if (!expectedUser || active !== expectedUser) {
      throw Object.assign(new Error('Konto zostalo zmienione. Wynik operacji odrzucono.'),
        { code: 'session/changed' });
    }
  };
}

export async function runInAccountSession(expectedUser, currentUser, operation) {
  const check = createAccountFence(expectedUser, currentUser);
  check();
  const result = await operation(check);
  check();
  return result;
}
