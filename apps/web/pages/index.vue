<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-amber-50">
    <div class="text-center max-w-md px-4">
      <h1 class="text-5xl font-bold text-amber-900 mb-2">baúl</h1>
      <p class="text-amber-700 text-lg mb-1">Your personal treasure chest.</p>
      <p class="text-amber-600 text-sm mb-8">
        Zero-knowledge password vault — your master password never leaves your device.
      </p>
      <div class="flex gap-4 justify-center">
        <NuxtLink
          to="/login"
          class="px-6 py-2 bg-amber-800 text-amber-50 rounded-lg hover:bg-amber-900 transition"
        >
          Open vault
        </NuxtLink>
        <NuxtLink
          to="/register"
          class="px-6 py-2 border border-amber-800 text-amber-800 rounded-lg hover:bg-amber-100 transition"
        >
          Create account
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
