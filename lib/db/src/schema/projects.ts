import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { users } from "./users";

export type RequirementStatus =
  | "not_started"
  | "in_progress"
  | "met"
  | "needs_attention";
export type RequirementPriority = "high" | "medium" | "low";

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const projectRequirements = pgTable(
  "project_requirements",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").notNull(),
    status: text("status")
      .$type<RequirementStatus>()
      .notNull()
      .default("not_started"),
    priority: text("priority")
      .$type<RequirementPriority>()
      .notNull()
      .default("medium"),
    notes: text("notes").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    projectRequirementUnique: uniqueIndex("project_requirement_unique").on(
      table.projectId,
      table.requirementId,
    ),
  }),
);

export const evidenceFiles = pgTable("evidence_files", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  requirementId: text("requirement_id").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  dataUrl: text("data_url").notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type Project = typeof projects.$inferSelect;
export type ProjectRequirement = typeof projectRequirements.$inferSelect;
export type EvidenceFile = typeof evidenceFiles.$inferSelect;
