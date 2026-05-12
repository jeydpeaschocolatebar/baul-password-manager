<script setup lang="ts">
const authStore = useAuthStore();
const router = useRouter();

const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);

async function submit() {
  error.value = "";
  loading.value = true;
  try {
    await authStore.login(email.value, password.value);
    router.push("/vault");
  } catch {
    // Intentionally vague — don't reveal whether email exists
    error.value = "Invalid email or password.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-amber-50">
    <div class="bg-white rounded-xl shadow-md p-8 w-full max-w-sm">
      <h2 class="text-2xl font-bold text-amber-900 mb-6">Open your vault</h2>
      <form @submit.prevent="submit" class="flex flex-col gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            v-model="email"
            type="email"
            required
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Master password</label>
          <input
            v-model="password"
            type="password"
            required
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <p v-if="error" class="text-red-600 text-sm">{{ error }}</p>
        <button
          type="submit"
          :disabled="loading"
          class="bg-amber-800 text-white rounded-lg px-4 py-2 hover:bg-amber-900 disabled:opacity-50 transition"
        >
          {{ loading ? "Unlocking vault…" : "Unlock vault" }}
        </button>
      </form>
      <p class="text-center text-sm text-gray-500 mt-4">
        No account?
        <NuxtLink to="/register" class="text-amber-700 hover:underline">Create one</NuxtLink>
      </p>
    </div>
  </div>
</template>
