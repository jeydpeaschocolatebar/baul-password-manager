<script setup lang="ts">
const authStore = useAuthStore();
const router = useRouter();

const email = ref("");
const password = ref("");
const confirm = ref("");
const error = ref("");
const loading = ref(false);

async function submit() {
  error.value = "";
  if (password.value !== confirm.value) {
    error.value = "Passwords do not match.";
    return;
  }
  if (password.value.length < 12) {
    error.value = "Master password must be at least 12 characters.";
    return;
  }
  loading.value = true;
  try {
    await authStore.register(email.value, password.value);
    // Auto-login after registration
    await authStore.login(email.value, password.value);
    router.push("/vault");
  } catch (e: unknown) {
    error.value = (e as { data?: { error?: string } })?.data?.error ?? "Registration failed.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-amber-50">
    <div class="bg-white rounded-xl shadow-md p-8 w-full max-w-sm">
      <h2 class="text-2xl font-bold text-amber-900 mb-6">Create your vault</h2>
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
            minlength="12"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <p class="text-xs text-gray-500 mt-1">Min 12 chars. This is never sent to the server.</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Confirm password</label>
          <input
            v-model="confirm"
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
          {{ loading ? "Deriving keys…" : "Create account" }}
        </button>
      </form>
      <p class="text-center text-sm text-gray-500 mt-4">
        Already have an account?
        <NuxtLink to="/login" class="text-amber-700 hover:underline">Sign in</NuxtLink>
      </p>
    </div>
  </div>
</template>
