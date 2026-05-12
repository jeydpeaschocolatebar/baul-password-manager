import { FastifyInstance } from "fastify";
import argon2 from "argon2";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";

export async function authRoutes(app: FastifyInstance) {
  // Returns the user's salt — client needs this before login to derive keys
  app.get<{ Params: { email: string } }>("/auth/salt/:email", async (req, reply) => {
    const user = await db.query.users.findFirst({
      where: eq(users.email, req.params.email),
    });
    if (!user) return reply.code(404).send({ error: "User not found" });
    return { salt: user.salt };
  });

  app.post<{
    Body: { email: string; salt: string; authHash: string };
  }>("/auth/register", async (req, reply) => {
    const { email, salt, authHash } = req.body;

    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existing) return reply.code(409).send({ error: "Email already registered" });

    // Server hashes the authKey again so a DB breach doesn't hand out the auth material directly
    const serverHash = await argon2.hash(authHash, { type: argon2.argon2id });

    await db.insert(users).values({
      id: crypto.randomUUID(),
      email,
      authHash: serverHash,
      salt,
      createdAt: new Date(),
    });

    return reply.code(201).send({ ok: true });
  });

  app.post<{
    Body: { email: string; authKey: string };
  }>("/auth/login", async (req, reply) => {
    const { email, authKey } = req.body;

    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (!user) return reply.code(401).send({ error: "Invalid credentials" });

    const valid = await argon2.verify(user.authHash, authKey);
    if (!valid) return reply.code(401).send({ error: "Invalid credentials" });

    const token = app.jwt.sign({ sub: user.id, email: user.email });
    return { token, salt: user.salt };
  });
}
