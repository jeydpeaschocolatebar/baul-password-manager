<script setup lang="ts">
import type { VaultEntryDecrypted } from "~/stores/vault";

const authStore = useAuthStore();
const vaultStore = useVaultStore();
const router = useRouter();

const CATEGORIES = ["general", "work", "personal", "finance", "social", "other"];

// Redirect if not logged in
onMounted(async () => {
  if (!authStore.isLoggedIn) {
    router.push("/login");
    return;
  }
  await vaultStore.fetchEntries();
});

// Category filter
const activeCategory = ref<string | null>(null);
const filteredEntries = computed(() =>
  activeCategory.value
    ? vaultStore.entries.filter((e) => e.category === activeCategory.value)
    : vaultStore.entries
);

// Add / edit modal state
const showModal = ref(false);
const editing = ref<VaultEntryDecrypted | null>(null);
const form = reactive({ name: "", category: "general", username: "", password: "", url: "", notes: "" });
const showPassword = ref(false);
const saving = ref(false);

function openAdd() {
  editing.value = null;
  Object.assign(form, { name: "", category: "general", username: "", password: "", url: "", notes: "" });
  showModal.value = true;
}

async function openEdit(entry: (typeof vaultStore.entries)[number]) {
  const decrypted = await vaultStore.decryptEntry(entry);
  editing.value = decrypted;
  Object.assign(form, {
    name: decrypted.name,
    category: decrypted.category,
    username: decrypted.username,
    password: decrypted.password,
    url: decrypted.url,
    notes: decrypted.notes,
  });
  showModal.value = true;
}

async function save() {
  saving.value = true;
  try {
    const payload = { username: form.username, password: form.password, url: form.url, notes: form.notes };
    if (editing.value) {
      await vaultStore.updateEntry(editing.value.id, form.name, form.category, payload);
    } else {
      await vaultStore.addEntry(form.name, form.category, payload);
    }
    showModal.value = false;
  } finally {
    saving.value = false;
  }
}

async function remove(id: string) {
  if (confirm("Delete this entry?")) await vaultStore.deleteEntry(id);
}

// Clipboard copy with 30s auto-clear
const copied = ref<string | null>(null);
let clearTimer: ReturnType<typeof setTimeout>;
async function copyPassword(entry: (typeof vaultStore.entries)[number]) {
  const decrypted = await vaultStore.decryptEntry(entry);
  await navigator.clipboard.writeText(decrypted.password);
  copied.value = entry.id;
  clearTimeout(clearTimer);
  clearTimer = setTimeout(async () => {
    await navigator.clipboard.writeText("");
    copied.value = null;
  }, 30000);
}

function logout() {
  authStore.logout();
  router.push("/");
}

const categoryColors: Record<string, string> = {
  general: "bg-gray-100 text-gray-600",
  work: "bg-blue-100 text-blue-700",
  personal: "bg-purple-100 text-purple-700",
  finance: "bg-green-100 text-green-700",
  social: "bg-pink-100 text-pink-700",
  other: "bg-orange-100 text-orange-700",
};
</script>

<template>
  <div class="min-h-screen bg-amber-50">
    <header class="bg-amber-800 text-amber-50 px-6 py-4 flex justify-between items-center shadow">
      <span class="text-xl font-bold tracking-wide">baúl</span>
      <div class="flex items-center gap-4">
        <span class="text-sm opacity-75">{{ authStore.email }}</span>
        <button @click="logout" class="text-sm underline hover:no-underline">Lock vault</button>
      </div>
    </header>

    <main class="max-w-2xl mx-auto px-4 py-8">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-semibold text-amber-900">
          {{ filteredEntries.length }} / {{ vaultStore.entries.length }} entries
        </h2>
        <button
          @click="openAdd"
          class="bg-amber-800 text-white px-4 py-2 rounded-lg hover:bg-amber-900 transition text-sm"
        >
          + Add entry
        </button>
      </div>

      <!-- Category filter pills -->
      <div class="flex flex-wrap gap-2 mb-4">
        <button
          @click="activeCategory = null"
          :class="['text-xs px-3 py-1 rounded-full border transition', activeCategory === null ? 'bg-amber-800 text-white border-amber-800' : 'border-gray-300 text-gray-600 hover:border-amber-600']"
        >
          All
        </button>
        <button
          v-for="cat in CATEGORIES"
          :key="cat"
          @click="activeCategory = activeCategory === cat ? null : cat"
          :class="['text-xs px-3 py-1 rounded-full border transition capitalize', activeCategory === cat ? 'bg-amber-800 text-white border-amber-800' : 'border-gray-300 text-gray-600 hover:border-amber-600']"
        >
          {{ cat }}
        </button>
      </div>

      <div v-if="vaultStore.entries.length === 0" class="text-center text-gray-400 py-16">
        Vault is empty. Add your first entry.
      </div>
      <div v-else-if="filteredEntries.length === 0" class="text-center text-gray-400 py-16">
        No entries in "{{ activeCategory }}" category.
      </div>

      <ul class="space-y-3">
        <li
          v-for="entry in filteredEntries"
          :key="entry.id"
          class="bg-white rounded-xl shadow-sm p-4 flex justify-between items-center"
        >
          <div>
            <div class="flex items-center gap-2 mb-1">
              <p class="font-medium text-gray-800">{{ entry.name }}</p>
              <span :class="['text-xs px-2 py-0.5 rounded-full capitalize', categoryColors[entry.category] ?? categoryColors.other]">
                {{ entry.category }}
              </span>
            </div>
            <p class="text-xs text-gray-400">Updated {{ new Date(entry.updatedAt).toLocaleDateString() }}</p>
          </div>
          <div class="flex gap-2">
            <button
              @click="copyPassword(entry)"
              class="text-xs px-3 py-1 rounded bg-amber-100 text-amber-800 hover:bg-amber-200 transition"
            >
              {{ copied === entry.id ? "Copied! (30s)" : "Copy pwd" }}
            </button>
            <button
              @click="openEdit(entry)"
              class="text-xs px-3 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
            >
              Edit
            </button>
            <button
              @click="remove(entry.id)"
              class="text-xs px-3 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 transition"
            >
              Delete
            </button>
          </div>
        </li>
      </ul>
    </main>

    <!-- Add / Edit modal -->
    <div v-if="showModal" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h3 class="text-lg font-bold text-amber-900 mb-4">
          {{ editing ? "Edit entry" : "New entry" }}
        </h3>
        <form @submit.prevent="save" class="flex flex-col gap-3">
          <input v-model="form.name" placeholder="Name (e.g. GitHub)" required class="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          <select v-model="form.category" class="border border-gray-300 rounded-lg px-3 py-2 text-sm capitalize">
            <option v-for="cat in CATEGORIES" :key="cat" :value="cat" class="capitalize">{{ cat }}</option>
          </select>
          <input v-model="form.username" placeholder="Username / email" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          <div class="relative">
            <input
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Password"
              class="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full pr-16"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
            >
              {{ showPassword ? "Hide" : "Show" }}
            </button>
          </div>
          <input v-model="form.url" placeholder="URL" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          <textarea v-model="form.notes" placeholder="Notes" rows="2" class="border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
          <div class="flex gap-2 justify-end mt-2">
            <button type="button" @click="showModal = false" class="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
              Cancel
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="px-4 py-2 text-sm bg-amber-800 text-white rounded-lg hover:bg-amber-900 disabled:opacity-50"
            >
              {{ saving ? "Encrypting…" : "Save" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
