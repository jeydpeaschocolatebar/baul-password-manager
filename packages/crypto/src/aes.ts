export interface EncryptedPayload {
  ciphertext: Uint8Array;
  iv: Uint8Array; // 12 bytes, unique per encryption
}

// Web Crypto requires ArrayBuffer, not SharedArrayBuffer — normalize input
function buf(arr: Uint8Array): ArrayBuffer {
  if (arr.buffer instanceof ArrayBuffer) return arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength);
  const ab = new ArrayBuffer(arr.byteLength);
  new Uint8Array(ab).set(arr);
  return ab;
}

/**
 * AES-256-GCM encryption using the Web Crypto API (browser + Node 18+).
 *
 * GCM mode provides both confidentiality and authenticity (AEAD).
 * A random 96-bit IV is generated per call — never reuse an IV with the same key.
 */
export async function encrypt(
  key: Uint8Array,
  plaintext: string
): Promise<EncryptedPayload> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    buf(key),
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );

  const enc = new TextEncoder();
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: buf(iv) }, cryptoKey, enc.encode(plaintext))
  );

  return { ciphertext, iv };
}

/**
 * Decrypts an AES-256-GCM payload. Throws if the key is wrong or data is tampered.
 * The GCM auth tag mismatch throws a DOMException — caller should handle it.
 */
export async function decrypt(
  key: Uint8Array,
  ciphertext: Uint8Array,
  iv: Uint8Array
): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    buf(key),
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: buf(iv) },
    cryptoKey,
    buf(ciphertext)
  );

  return new TextDecoder().decode(plaintext);
}
