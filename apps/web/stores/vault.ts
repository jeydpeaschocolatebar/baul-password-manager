import { defineStore } from "pinia";
import { encrypt, decrypt, toBase64, fromBase64 } from "@baul/crypto";

export interface VaultEntry {
  id: string;
  name: string;
  category: string;
  encryptedData: string;
  iv: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultEntryDecrypted {
  id: string;
  name: string;
  category: string;
  username: string;
  password: string;
  url: string;
  notes: string;
}

export const useVaultStore = defineStore("vault", () => {
  // Encryption key lives only in memory — never persisted to localStorage or cookies
  const encryptionKey = ref<Uint8Array | null>(null);
  const entries = ref<VaultEntry[]>([]);
  const config = useRuntimeConfig();
  const authStore = useAuthStore();

  function setEncryptionKey(key: Uint8Array) {
    encryptionKey.value = key;
  }

  function clear() {
    // Zero out the key reference on logout
    encryptionKey.value = null;
    entries.value = [];
  }

  async function fetchEntries() {
    entries.value = await $fetch<VaultEntry[]>("/vault", {
      baseURL: config.public.apiBase,
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
  }

  async function decryptEntry(entry: VaultEntry): Promise<VaultEntryDecrypted> {
    if (!encryptionKey.value) throw new Error("Not logged in");
    const plaintext = await decrypt(
      encryptionKey.value,
      fromBase64(entry.encryptedData),
      fromBase64(entry.iv)
    );
    const data = JSON.parse(plaintext);
    return { id: entry.id, name: entry.name, category: entry.category, ...data };
  }

  async function addEntry(
    name: string,
    category: string,
    payload: { username: string; password: string; url: string; notes: string }
  ) {
    if (!encryptionKey.value) throw new Error("Not logged in");
    const { ciphertext, iv } = await encrypt(encryptionKey.value, JSON.stringify(payload));
    const body = {
      name,
      category,
      encryptedData: toBase64(ciphertext),
      iv: toBase64(iv),
    };
    const { id } = await $fetch<{ id: string }>("/vault", {
      baseURL: config.public.apiBase,
      method: "POST",
      headers: { Authorization: `Bearer ${authStore.token}` },
      body,
    });
    await fetchEntries();
    return id;
  }

  async function updateEntry(
    id: string,
    name: string,
    category: string,
    payload: { username: string; password: string; url: string; notes: string }
  ) {
    if (!encryptionKey.value) throw new Error("Not logged in");
    const { ciphertext, iv } = await encrypt(encryptionKey.value, JSON.stringify(payload));
    await $fetch(`/vault/${id}`, {
      baseURL: config.public.apiBase,
      method: "PUT",
      headers: { Authorization: `Bearer ${authStore.token}` },
      body: { name, category, encryptedData: toBase64(ciphertext), iv: toBase64(iv) },
    });
    await fetchEntries();
  }

  async function deleteEntry(id: string) {
    await $fetch(`/vault/${id}`, {
      baseURL: config.public.apiBase,
      method: "DELETE",
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
    entries.value = entries.value.filter((e) => e.id !== id);
  }

  return {
    entries,
    setEncryptionKey,
    clear,
    fetchEntries,
    decryptEntry,
    addEntry,
    updateEntry,
    deleteEntry,
  };
});
