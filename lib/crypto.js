import crypto from 'crypto';

const DEFAULT_ALGO = 'aes-256-gcm';

export function getKey() {
  const raw = process.env.STORAGE_KEY || '';
  const key = crypto.createHash('sha256').update(raw).digest();
  return key; // 32 bytes
}

export function encrypt(buffer) {
  const iv = crypto.randomBytes(12);
  const key = getKey();
  const cipher = crypto.createCipheriv(DEFAULT_ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([Buffer.from('01', 'hex'), iv, tag, enc]);
}

export function decrypt(buffer) {
  const version = buffer.subarray(0, 1); // future use
  const iv = buffer.subarray(1, 13);
  const tag = buffer.subarray(13, 29);
  const data = buffer.subarray(29);
  const key = getKey();
  const decipher = crypto.createDecipheriv(DEFAULT_ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}


