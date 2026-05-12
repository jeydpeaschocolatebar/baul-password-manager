import { argon2id } from "@noble/hashes/argon2";
import { hkdf } from "@noble/hashes/hkdf";
import { sha256 } from "@noble/hashes/sha256";

export interface DerivedKeys {
  encryptionKey: Uint8Array; // 32 bytes — AES-256 key, never leaves client
  authKey: Uint8Array;       // 32 bytes — sent to server for login
}

/**
 * Derives two independent 256-bit keys from the master password.
 *
 * Argon2id protects against brute-force by being memory-hard.
 * HKDF splits the output so encryption key and auth key are cryptographically independent.
 * The master password itself is never stored or transmitted.
 */
export function deriveKeys(masterPassword: string, salt: Uint8Array): DerivedKeys {
  const enc = new TextEncoder();

  // Argon2id: memory=64MB, iterations=3, parallelism=1 → ~1s on typical hardware
  const raw = argon2id(enc.encode(masterPassword), salt, {
    t: 3,
    m: 65536, // 64 MiB
    p: 1,
    dkLen: 64, // 512 bits total
  });

  // Split into two independent keys via HKDF so they're cryptographically isolated
  const encryptionKey = hkdf(sha256, raw, salt, enc.encode("baul-encryption-key"), 32);
  const authKey = hkdf(sha256, raw, salt, enc.encode("baul-auth-key"), 32);

  return { encryptionKey, authKey };
}

export function generateSalt(): Uint8Array {
  const salt = new Uint8Array(32);
  crypto.getRandomValues(salt);
  return salt;
}

export function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

export function fromBase64(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
