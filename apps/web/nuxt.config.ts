export default defineNuxtConfig({
  modules: ["@nuxtjs/tailwindcss", "@pinia/nuxt"],
  runtimeConfig: {
    public: {
      apiBase: process.env.API_BASE ?? "http://localhost:4000",
    },
  },
  devtools: { enabled: true },
});
