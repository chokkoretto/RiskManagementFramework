import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, users } from "@workspace/db";

declare module "express-session" {
  interface SessionData {
    userId?: number;
    role?: "admin" | "user";
  }
}

async function loadCurrentUser(req: Request) {
  if (!req.session.userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, req.session.userId));
  if (!user) return null;
  // Keep cached role in sync with DB so future checks reflect current role.
  req.session.role = user.role as "admin" | "user";
  return user;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = await loadCurrentUser(req);
  if (!user) {
    req.session.destroy(() => {
      res.status(401).json({ error: "Not authenticated" });
    });
    return;
  }
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = await loadCurrentUser(req);
  if (!user) {
    req.session.destroy(() => {
      res.status(401).json({ error: "Not authenticated" });
    });
    return;
  }
  if (user.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}
