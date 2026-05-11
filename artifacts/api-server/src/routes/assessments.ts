import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, assessments, type FunctionScore, type Recommendation } from "@workspace/db";
import { CreateAssessmentBody } from "@workspace/api-zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { requireAuth } from "../middlewares/auth";
import { NIST_SYSTEM_PROMPT } from "../lib/nist-prompt";

const router: IRouter = Router();

const FUNCTIONS: Array<FunctionScore["function"]> = ["Govern", "Map", "Measure", "Manage"];
const PRIORITIES = new Set<Recommendation["priority"]>(["high", "medium", "low"]);

function clampScore(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

type ParsedAssessment = {
  summary: string;
  overallMaturity: string;
  scores: FunctionScore[];
  recommendations: Recommendation[];
};

function parseAssessmentJson(text: string): ParsedAssessment {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model did not return JSON");
  const obj = JSON.parse(cleaned.slice(start, end + 1));

  const summary = typeof obj.summary === "string" ? obj.summary : "";
  const overallMaturity =
    typeof obj.overallMaturity === "string" ? obj.overallMaturity : "Initial";

  const rawScores = Array.isArray(obj.scores) ? obj.scores : [];
  const scores: FunctionScore[] = FUNCTIONS.map((fn) => {
    const found = rawScores.find(
      (s: { function?: string }) =>
        typeof s?.function === "string" && s.function.toLowerCase() === fn.toLowerCase()
    );
    return {
      function: fn,
      currentScore: clampScore(found?.currentScore),
      targetScore: clampScore(found?.targetScore ?? 80),
      rationale: typeof found?.rationale === "string" ? found.rationale : "",
    };
  });

  const rawRecs = Array.isArray(obj.recommendations) ? obj.recommendations : [];
  const recommendations: Recommendation[] = rawRecs
    .map((r: Partial<Recommendation> | undefined): Recommendation | null => {
      if (!r) return null;
      const fn = FUNCTIONS.find(
        (f) => typeof r?.function === "string" && f.toLowerCase() === r.function.toLowerCase()
      );
      if (!fn) return null;
      const priority = PRIORITIES.has(r?.priority as Recommendation["priority"])
        ? (r.priority as Recommendation["priority"])
        : "medium";
      return {
        function: fn,
        subcategory: typeof r?.subcategory === "string" ? r.subcategory : `${fn.toUpperCase()} 1`,
        priority,
        action: typeof r?.action === "string" ? r.action : "",
      };
    })
    .filter((r: Recommendation | null): r is Recommendation => r !== null && r.action.length > 0);

  return { summary, overallMaturity, scores, recommendations };
}

function serializeAssessment(a: typeof assessments.$inferSelect) {
  return {
    id: a.id,
    userId: a.userId,
    prompt: a.prompt,
    summary: a.summary,
    overallMaturity: a.overallMaturity,
    scores: a.scores,
    recommendations: a.recommendations,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/assessments", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select({
      id: assessments.id,
      userId: assessments.userId,
      prompt: assessments.prompt,
      overallMaturity: assessments.overallMaturity,
      createdAt: assessments.createdAt,
    })
    .from(assessments)
    .where(eq(assessments.userId, req.session.userId!))
    .orderBy(desc(assessments.createdAt));
  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      prompt: r.prompt,
      overallMaturity: r.overallMaturity,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.get("/assessments/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [row] = await db
    .select()
    .from(assessments)
    .where(and(eq(assessments.id, id), eq(assessments.userId, req.session.userId!)));
  if (!row) {
    res.status(404).json({ error: "Assessment not found" });
    return;
  }
  res.json(serializeAssessment(row));
});

router.post("/assessments", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAssessmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let parsedResult: ParsedAssessment;
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: NIST_SYSTEM_PROMPT,
      messages: [{ role: "user", content: parsed.data.prompt }],
    });
    const block = message.content[0];
    const text = block && block.type === "text" ? block.text : "";
    if (!text) throw new Error("Empty response from model");
    parsedResult = parseAssessmentJson(text);
  } catch (err) {
    req.log.error({ err }, "Failed to generate assessment");
    res.status(502).json({ error: "Failed to generate assessment. Please try again." });
    return;
  }

  const [created] = await db
    .insert(assessments)
    .values({
      userId: req.session.userId!,
      prompt: parsed.data.prompt,
      summary: parsedResult.summary,
      overallMaturity: parsedResult.overallMaturity,
      scores: parsedResult.scores,
      recommendations: parsedResult.recommendations,
    })
    .returning();

  res.status(201).json(serializeAssessment(created));
});

export default router;
