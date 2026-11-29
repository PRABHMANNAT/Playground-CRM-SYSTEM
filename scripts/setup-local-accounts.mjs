import { randomBytes, pbkdf2Sync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const seedPath = resolve(root, 'apps/beta-web/public/local-accounts.json');
const credentialsPath = resolve(root, '.playground/local-login-credentials.txt');
if (existsSync(seedPath)) {
  console.log('Local accounts already provisioned. Credentials: .playground/local-login-credentials.txt');
} else {
  const credentials = [];
  const accounts = [['adhiraj', 'adi', 'Adhiraj'], ['veer', 'veer', 'Veer'], ['prabh', 'prabh', 'Prabh']].map(([id, username, displayName]) => {
    const password = randomBytes(15).toString('base64url');
    const salt = randomBytes(16).toString('hex');
    const iterations = 600000;
    credentials.push(`${displayName}\nUsername: ${username}\nPassword: ${password}\n`);
    return { id, username, displayName, email: '', bio: '', timezone: 'Asia/Kolkata', theme: 'light', credential: { salt, iterations, hash: pbkdf2Sync(password, Buffer.from(salt, 'hex'), iterations, 32, 'sha256').toString('hex') } };
  });
  mkdirSync(dirname(credentialsPath), { recursive: true });
  writeFileSync(credentialsPath, 'PLAYGROUND HQ — LOCAL PREVIEW ACCOUNTS\n\n' + credentials.join('\n') + '\nThese accounts work only in this browser preview. Change passwords in Personal settings.\nInitial passwords stop working after you change them. Browser data clearing resets local changes.\nKeep this file private. It is excluded from Git.\n', { flag: 'wx' });
  writeFileSync(seedPath, JSON.stringify({ version: 1, accounts }, null, 2), { flag: 'wx' });
  console.log('Provisioned Adhiraj, Veer, and Prabh. Credentials: .playground/local-login-credentials.txt');
}
