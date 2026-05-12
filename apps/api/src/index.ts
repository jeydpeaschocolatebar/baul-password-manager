import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { authRoutes } from "./routes/auth.js";
import { vaultRoutes } from "./routes/vault.js";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
});

await app.register(jwt, {
  secret: process.env.JWT_SECRET ?? "change-me-in-production-use-a-long-random-string",
});

await app.register(authRoutes);
await app.register(vaultRoutes);

app.get("/health", async () => ({ ok: true }));

try {
  await app.listen({ port: Number(process.env.PORT ?? 4000), host: "0.0.0.0" });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
