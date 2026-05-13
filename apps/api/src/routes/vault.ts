import { FastifyInstance } from "fastify";
import { eq, and } from "drizzle-orm";
import { db } from "../db/index.js";
import { vaultEntries } from "../db/schema.js";

export async function vaultRoutes(app: FastifyInstance) {
  // All vault routes require a valid JWT
  app.addHook("onRequest", async (req, reply) => {
    try {
      await req.jwtVerify();
    } catch {
      reply.code(401).send({ error: "Unauthorized" });
    }
  });

  app.get("/vault", async (req) => {
    const userId = (req.user as { sub: string }).sub;
    return db.query.vaultEntries.findMany({
      where: eq(vaultEntries.userId, userId),
      columns: { userId: false },
    });
  });

  app.post<{
    Body: { name: string; category?: string; encryptedData: string; iv: string };
  }>("/vault", async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const { name, category = "general", encryptedData, iv } = req.body;

    const now = new Date();
    const entry = {
      id: crypto.randomUUID(),
      userId,
      name,
      category,
      encryptedData,
      iv,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(vaultEntries).values(entry);
    return reply.code(201).send({ id: entry.id });
  });

  app.put<{
    Params: { id: string };
    Body: { name?: string; category?: string; encryptedData?: string; iv?: string };
  }>("/vault/:id", async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const { id } = req.params;

    const existing = await db.query.vaultEntries.findFirst({
      where: and(eq(vaultEntries.id, id), eq(vaultEntries.userId, userId)),
    });
    if (!existing) return reply.code(404).send({ error: "Not found" });

    await db
      .update(vaultEntries)
      .set({ ...req.body, updatedAt: new Date() })
      .where(and(eq(vaultEntries.id, id), eq(vaultEntries.userId, userId)));

    return { ok: true };
  });

  app.delete<{ Params: { id: string } }>("/vault/:id", async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    const { id } = req.params;

    const existing = await db.query.vaultEntries.findFirst({
      where: and(eq(vaultEntries.id, id), eq(vaultEntries.userId, userId)),
    });
    if (!existing) return reply.code(404).send({ error: "Not found" });

    await db
      .delete(vaultEntries)
      .where(and(eq(vaultEntries.id, id), eq(vaultEntries.userId, userId)));

    return { ok: true };
  });
}
