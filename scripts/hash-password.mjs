// Uso: npm run senha -- "minha senha"
// Gera o valor de ADMIN_PASSWORD_HASH (a senha em si nunca é guardada).
import { webcrypto as crypto } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Informe uma senha com pelo menos 10 caracteres: npm run senha -- "sua senha"');
  process.exit(1);
}
const iterations = 100_000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
const b64 = (u8) => Buffer.from(u8).toString('base64url');
console.log(`pbkdf2:${iterations}:${b64(salt)}:${b64(new Uint8Array(bits))}`);
