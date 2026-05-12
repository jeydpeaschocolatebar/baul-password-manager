import { defineStore } from "pinia";
import { deriveKeys, generateSalt, toBase64, fromBase64 } from "@baul/crypto";
import { useVaultStore } from "./vault";

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(null);
  const email = ref<string | null>(null);
  const config = useRuntimeConfig();

  const isLoggedIn = computed(() => !!token.value);

  async function register(userEmail: string, masterPassword: string) {
    const salt = generateSalt();
    const { authKey } = deriveKeys(masterPassword, salt);

    await $fetch("/auth/register", {
      baseURL: config.public.apiBase,
      method: "POST",
      body: {
        email: userEmail,
        salt: toBase64(salt),
        authHash: toBase64(authKey),
      },
    });
  }

  async function login(userEmail: string, masterPassword: string) {
    // Step 1: fetch the user's salt from server (required before we can derive keys)
    const { salt: saltB64 } = await $fetch<{ salt: string }>(`/auth/salt/${userEmail}`, {
      baseURL: config.public.apiBase,
    });

    const salt = fromBase64(saltB64);
    const { encryptionKey, authKey } = deriveKeys(masterPassword, salt);

    // Step 2: authenticate with derived authKey (never the master password)
    const { token: jwt } = await $fetch<{ token: string }>("/auth/login", {
      baseURL: config.public.apiBase,
      method: "POST",
      body: { email: userEmail, authKey: toBase64(authKey) },
    });

    token.value = jwt;
    email.value = userEmail;

    // Hand encryption key to vault store — it lives only in memory
    const vaultStore = useVaultStore();
    vaultStore.setEncryptionKey(encryptionKey);
  }

  function logout() {
    const vaultStore = useVaultStore();
    vaultStore.clear();
    token.value = null;
    email.value = null;
  }

  return { token, email, isLoggedIn, register, login, logout };
});
