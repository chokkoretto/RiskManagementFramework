import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, users } from "@workspace/db";
import { logger } from "./logger";

const DEFAULT_ADMIN_EMAIL = "admin@example.com";
const DEFAULT_ADMIN_PASSWORD = "admin123";

export async function ensureSeedAdmin(): Promise<void> {
  const [existing] = await db.select().from(users).where(eq(users.email, DEFAULT_ADMIN_EMAIL));
  if (existing) return;
  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
  await db.insert(users).values({
    email: DEFAULT_ADMIN_EMAIL,
    name: "Default Admin",
    role: "admin",
    passwordHash,
  });
  logger.info(
    { email: DEFAULT_ADMIN_EMAIL },
    "Seeded default admin account — change the password immediately via the Admin Users page"
  );
}
