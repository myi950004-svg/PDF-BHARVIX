/** Real browser-native AES-256-GCM encrypted vault wrapper for Protect PDF / Unlock PDF */

const MAGIC = new TextEncoder().encode('DBXVAULT1');

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptBytesWithPassword(
  data: Uint8Array,
  password: string,
  originalName: string,
  permissions: { allowPrint: boolean; allowCopy: boolean; allowEdit: boolean }
): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);

  const metaBytes = new TextEncoder().encode(
    JSON.stringify({ name: originalName, permissions, createdAt: new Date().toISOString() })
  );
  const metaLen = new Uint8Array(4);
  new DataView(metaLen.buffer).setUint32(0, metaBytes.byteLength);

  const plain = new Uint8Array(4 + metaBytes.byteLength + data.byteLength);
  plain.set(metaLen, 0);
  plain.set(metaBytes, 4);
  plain.set(data, 4 + metaBytes.byteLength);

  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, plain as BufferSource));
  const out = new Uint8Array(MAGIC.byteLength + salt.byteLength + iv.byteLength + cipher.byteLength);
  out.set(MAGIC, 0);
  out.set(salt, MAGIC.byteLength);
  out.set(iv, MAGIC.byteLength + salt.byteLength);
  out.set(cipher, MAGIC.byteLength + salt.byteLength + iv.byteLength);
  return out;
}

export function isEncryptedVault(bytes: Uint8Array): boolean {
  if (bytes.byteLength < MAGIC.byteLength + 28) return false;
  for (let i = 0; i < MAGIC.byteLength; i++) {
    if (bytes[i] !== MAGIC[i]) return false;
  }
  return true;
}

export async function decryptVaultBytes(
  vaultBytes: Uint8Array,
  password: string
): Promise<{ bytes: Uint8Array; name: string; permissions: { allowPrint: boolean; allowCopy: boolean; allowEdit: boolean } }> {
  if (!isEncryptedVault(vaultBytes)) {
    throw new Error('This file is not a DocuBox AES-256 vault container.');
  }
  const offsetSalt = MAGIC.byteLength;
  const offsetIv = offsetSalt + 16;
  const offsetCipher = offsetIv + 12;
  const salt = vaultBytes.slice(offsetSalt, offsetIv);
  const iv = vaultBytes.slice(offsetIv, offsetCipher);
  const cipher = vaultBytes.slice(offsetCipher);
  const key = await deriveKey(password, salt);

  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, cipher as BufferSource);
  const plain = new Uint8Array(plainBuf);
  const metaLen = new DataView(plain.buffer, plain.byteOffset, 4).getUint32(0);
  const meta = JSON.parse(new TextDecoder().decode(plain.slice(4, 4 + metaLen)));
  const bytes = plain.slice(4 + metaLen);
  return {
    bytes,
    name: meta.name || 'unlocked.pdf',
    permissions: meta.permissions || { allowPrint: true, allowCopy: true, allowEdit: true },
  };
}
