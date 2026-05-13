import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").unique().notNull(),
  // Argon2id hash of the authKey — NOT the master password
  authHash: text("auth_hash").notNull(),
  // base64 salt used by client to derive keys via Argon2id
  salt: text("salt").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const vaultEntries = sqliteTable("vault_entries", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // Plaintext fields — metadata, not secrets
  name: text("name").notNull(),
  category: text("category").default("general").notNull(),
  // AES-256-GCM ciphertext (base64) of JSON: { username, password, url, notes }
  encryptedData: text("encrypted_data").notNull(),
  // base64 IV — unique per entry, required for decryption
  iv: text("iv").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type VaultEntry = typeof vaultEntries.$inferSelect;
export type NewVaultEntry = typeof vaultEntries.$inferInsert;
