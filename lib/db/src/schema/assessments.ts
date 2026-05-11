import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

import { users } from "./users";

export type FunctionScore = {
  function: "Govern" | "Map" | "Measure" | "Manage";
  currentScore: number;
  targetScore: number;
  rationale: string;
};

export type Recommendation = {
  function: "Govern" | "Map" | "Measure" | "Manage";
  subcategory: string;
  priority: "high" | "medium" | "low";
  action: string;
};

export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  summary: text("summary").notNull(),
  overallMaturity: text("overall_maturity").notNull(),
  scores: jsonb("scores").$type<FunctionScore[]>().notNull(),
  recommendations: jsonb("recommendations").$type<Recommendation[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Assessment = typeof assessments.$inferSelect;
export type InsertAssessment = typeof assessments.$inferInsert;
