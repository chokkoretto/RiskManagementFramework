import { Router, type IRouter, type Request } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db,
  evidenceFiles,
  projectRequirements,
  projects,
  type EvidenceFile,
  type Project,
  type ProjectRequirement,
  type RequirementPriority,
  type RequirementStatus,
} from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import {
  getRequirement,
  NIST_REQUIREMENTS,
  type NistRequirement,
} from "../lib/nist-requirements";

const router: IRouter = Router();

const STATUS_VALUES = [
  "not_started",
  "in_progress",
  "met",
  "needs_attention",
] as const;
const PRIORITY_VALUES = ["high", "medium", "low"] as const;
const VIEWABLE_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseCreateProjectBody(
  body: unknown,
): { name: string; description: string } | string {
  if (!isRecord(body)) return "Request body must be an object";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return "Project name is required";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  return { name, description };
}

function parseUpdateRequirementBody(
  body: unknown,
):
  | {
      status?: RequirementStatus;
      priority?: RequirementPriority;
      notes?: string;
    }
  | string {
  if (!isRecord(body)) return "Request body must be an object";
  const result: {
    status?: RequirementStatus;
    priority?: RequirementPriority;
    notes?: string;
  } = {};

  if (body.status !== undefined) {
    if (
      typeof body.status !== "string" ||
      !STATUS_VALUES.includes(body.status as RequirementStatus)
    ) {
      return "Invalid requirement status";
    }
    result.status = body.status as RequirementStatus;
  }

  if (body.priority !== undefined) {
    if (
      typeof body.priority !== "string" ||
      !PRIORITY_VALUES.includes(body.priority as RequirementPriority)
    ) {
      return "Invalid requirement priority";
    }
    result.priority = body.priority as RequirementPriority;
  }

  if (body.notes !== undefined) {
    if (typeof body.notes !== "string")
      return "Requirement notes must be a string";
    result.notes = body.notes.trim();
  }

  return result;
}

function parseUploadEvidenceBody(
  body: unknown,
): { fileName: string; mimeType: string; dataUrl: string } | string {
  if (!isRecord(body)) return "Request body must be an object";
  const fileName =
    typeof body.fileName === "string" ? body.fileName.trim() : "";
  const mimeType =
    typeof body.mimeType === "string" ? body.mimeType.trim() : "";
  const dataUrl = typeof body.dataUrl === "string" ? body.dataUrl.trim() : "";
  if (!fileName) return "File name is required";
  if (!mimeType) return "MIME type is required";
  if (!dataUrl) return "File data is required";
  return { fileName, mimeType, dataUrl };
}

type RequirementOverview = NistRequirement & {
  status: RequirementStatus;
  priority: RequirementPriority;
  notes: string;
  evidence: SerializedEvidence[];
};

type SerializedEvidence = ReturnType<typeof serializeEvidence>;

function parseId(req: Request, key = "id"): number | null {
  const p = req.params[key];
  const raw = Array.isArray(p) ? p[0] : p;
  if (typeof raw !== "string") return null;
  const id = parseInt(raw, 10);
  return Number.isFinite(id) ? id : null;
}

function serializeProject(project: Project) {
  return {
    id: project.id,
    userId: project.userId,
    name: project.name,
    description: project.description,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

function serializeEvidence(evidence: EvidenceFile) {
  return {
    id: evidence.id,
    projectId: evidence.projectId,
    requirementId: evidence.requirementId,
    fileName: evidence.fileName,
    mimeType: evidence.mimeType,
    dataUrl: evidence.dataUrl,
    isViewable: VIEWABLE_MIME_TYPES.has(evidence.mimeType),
    uploadedAt: evidence.uploadedAt.toISOString(),
  };
}

async function getOwnedProject(
  projectId: number,
  userId: number,
): Promise<Project | null> {
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
  return project ?? null;
}

function buildRequirementOverview(
  requirementRows: ProjectRequirement[],
  evidenceRows: EvidenceFile[],
): RequirementOverview[] {
  const rowByRequirement = new Map(
    requirementRows.map((row) => [row.requirementId, row]),
  );
  const evidenceByRequirement = new Map<string, SerializedEvidence[]>();

  for (const evidence of evidenceRows) {
    const existing = evidenceByRequirement.get(evidence.requirementId) ?? [];
    existing.push(serializeEvidence(evidence));
    evidenceByRequirement.set(evidence.requirementId, existing);
  }

  return NIST_REQUIREMENTS.map((requirement) => {
    const row = rowByRequirement.get(requirement.id);
    return {
      ...requirement,
      status: row?.status ?? "not_started",
      priority: row?.priority ?? "medium",
      notes: row?.notes ?? "",
      evidence: evidenceByRequirement.get(requirement.id) ?? [],
    };
  });
}

router.get("/requirements", requireAuth, (_req, res): void => {
  res.json(NIST_REQUIREMENTS);
});

router.get("/projects", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.userId, req.session.userId!))
    .orderBy(desc(projects.updatedAt));

  const summaries = await Promise.all(
    rows.map(async (project) => {
      const requirementRows = await db
        .select()
        .from(projectRequirements)
        .where(eq(projectRequirements.projectId, project.id));
      const evidenceRows = await db
        .select()
        .from(evidenceFiles)
        .where(eq(evidenceFiles.projectId, project.id));
      const requirements = buildRequirementOverview(
        requirementRows,
        evidenceRows,
      );
      return {
        ...serializeProject(project),
        requirementCount: requirements.length,
        metCount: requirements.filter(
          (requirement) => requirement.status === "met",
        ).length,
        needsAttentionCount: requirements.filter(
          (requirement) =>
            requirement.status === "needs_attention" ||
            requirement.priority === "high",
        ).length,
        evidenceCount: evidenceRows.length,
      };
    }),
  );

  res.json(summaries);
});

router.post("/projects", requireAuth, async (req, res): Promise<void> => {
  const parsed = parseCreateProjectBody(req.body);
  if (typeof parsed === "string") {
    res.status(400).json({ error: parsed });
    return;
  }

  const [created] = await db
    .insert(projects)
    .values({
      userId: req.session.userId!,
      name: parsed.name,
      description: parsed.description,
      updatedAt: new Date(),
    })
    .returning();

  res.status(201).json(serializeProject(created));
});

router.get("/projects/:id", requireAuth, async (req, res): Promise<void> => {
  const projectId = parseId(req);
  if (projectId == null) {
    res.status(400).json({ error: "Invalid project id" });
    return;
  }

  const project = await getOwnedProject(projectId, req.session.userId!);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const requirementRows = await db
    .select()
    .from(projectRequirements)
    .where(eq(projectRequirements.projectId, project.id));
  const evidenceRows = await db
    .select()
    .from(evidenceFiles)
    .where(eq(evidenceFiles.projectId, project.id))
    .orderBy(desc(evidenceFiles.uploadedAt));

  const requirements = buildRequirementOverview(requirementRows, evidenceRows);
  res.json({
    project: serializeProject(project),
    requirements,
    checklist: requirements
      .filter((requirement) => requirement.status !== "met")
      .sort((a, b) => {
        const priorityRank: Record<RequirementPriority, number> = {
          high: 0,
          medium: 1,
          low: 2,
        };
        return priorityRank[a.priority] - priorityRank[b.priority];
      }),
  });
});

router.patch(
  "/projects/:id/requirements/:requirementId",
  requireAuth,
  async (req, res): Promise<void> => {
    const projectId = parseId(req);
    const requirementId = req.params.requirementId;
    if (
      projectId == null ||
      typeof requirementId !== "string" ||
      !getRequirement(requirementId)
    ) {
      res.status(400).json({ error: "Invalid project or requirement id" });
      return;
    }

    const parsed = parseUpdateRequirementBody(req.body);
    if (typeof parsed === "string") {
      res.status(400).json({ error: parsed });
      return;
    }

    const project = await getOwnedProject(projectId, req.session.userId!);
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const updateSet: Partial<typeof projectRequirements.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.status !== undefined) updateSet.status = parsed.status;
    if (parsed.priority !== undefined) updateSet.priority = parsed.priority;
    if (parsed.notes !== undefined) updateSet.notes = parsed.notes;

    const [upserted] = await db
      .insert(projectRequirements)
      .values({
        projectId,
        requirementId,
        status: parsed.status ?? "not_started",
        priority: parsed.priority ?? "medium",
        notes: parsed.notes ?? "",
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          projectRequirements.projectId,
          projectRequirements.requirementId,
        ],
        set: updateSet,
      })
      .returning();

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, projectId));
    res.json({ ...upserted, updatedAt: upserted.updatedAt.toISOString() });
  },
);

router.post(
  "/projects/:id/requirements/:requirementId/evidence",
  requireAuth,
  async (req, res): Promise<void> => {
    const projectId = parseId(req);
    const requirementId = req.params.requirementId;
    if (
      projectId == null ||
      typeof requirementId !== "string" ||
      !getRequirement(requirementId)
    ) {
      res.status(400).json({ error: "Invalid project or requirement id" });
      return;
    }

    const parsed = parseUploadEvidenceBody(req.body);
    if (typeof parsed === "string") {
      res.status(400).json({ error: parsed });
      return;
    }

    const project = await getOwnedProject(projectId, req.session.userId!);
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const [created] = await db
      .insert(evidenceFiles)
      .values({
        projectId,
        requirementId,
        fileName: parsed.fileName,
        mimeType: parsed.mimeType,
        dataUrl: parsed.dataUrl,
      })
      .returning();

    await db
      .insert(projectRequirements)
      .values({ projectId, requirementId, updatedAt: new Date() })
      .onConflictDoNothing({
        target: [
          projectRequirements.projectId,
          projectRequirements.requirementId,
        ],
      });
    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, projectId));

    res.status(201).json(serializeEvidence(created));
  },
);

router.delete(
  "/projects/:id/evidence/:evidenceId",
  requireAuth,
  async (req, res): Promise<void> => {
    const projectId = parseId(req);
    const evidenceId = parseId(req, "evidenceId");
    if (projectId == null || evidenceId == null) {
      res.status(400).json({ error: "Invalid project or evidence id" });
      return;
    }

    const project = await getOwnedProject(projectId, req.session.userId!);
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const [deleted] = await db
      .delete(evidenceFiles)
      .where(
        and(
          eq(evidenceFiles.id, evidenceId),
          eq(evidenceFiles.projectId, projectId),
        ),
      )
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Evidence not found" });
      return;
    }

    await db
      .update(projects)
      .set({ updatedAt: sql`now()` })
      .where(eq(projects.id, projectId));
    res.sendStatus(204);
  },
);

export default router;
