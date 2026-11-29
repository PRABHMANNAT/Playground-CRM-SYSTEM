const IDS = ['adhiraj', 'veer', 'prabh'];

// Only the browser preview's public profile fields and password verifiers belong
// in this payload. Plaintext passwords and arbitrary environment values do not.
export function parsePreviewAccountSeed(raw) {
  let seed;
  try { seed = JSON.parse(raw); }
  catch { throw new Error('PLAYGROUND_PREVIEW_ACCOUNTS_JSON must contain valid account seed JSON.'); }
  const accounts = seed?.accounts;
  if (seed?.version !== 1 || !Array.isArray(accounts) || accounts.length !== 3 ||
      !IDS.every((id) => accounts.some((account) => account?.id === id))) {
    throw new Error('The preview account seed must contain Adhiraj, Veer, and Prabh (version 1).');
  }
  const usernames = new Set();
  return { version: 1, accounts: accounts.map((account) => {
    const credential = account.credential;
    if (typeof account.username !== 'string' || !/^[a-z0-9][a-z0-9._-]{2,31}$/.test(account.username) ||
        usernames.has(account.username) || typeof account.displayName !== 'string' || !account.displayName.trim() ||
        !/^[a-f0-9]{32}$/.test(credential?.salt) || !/^[a-f0-9]{64}$/.test(credential?.hash) ||
        !Number.isInteger(credential?.iterations) || credential.iterations < 100000 || credential.iterations > 1000000) {
      throw new Error('The preview account seed has invalid profile fields or password hashes.');
    }
    usernames.add(account.username);
    return { id: account.id, username: account.username, displayName: account.displayName.trim(), email: '', bio: '', timezone: 'Asia/Kolkata', theme: 'light', credential: { salt: credential.salt, hash: credential.hash, iterations: credential.iterations } };
  }) };
}
