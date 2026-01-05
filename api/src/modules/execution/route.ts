import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  executionPlanService,
  executionAdrService,
  executionRunService,
  decisionService,
  readService,
} from "../../lib/services";
import {
  // Execution Plans
  listExecutionPlansQuery,
  getExecutionPlanParams,
  draftExecutionPlanInput,
  approveExecutionPlanInput,
  cancelExecutionPlanInput,
  // Execution Runs
  listExecutionRunsQuery,
  getExecutionRunParams,
  startExecutionRunInput,
  setExecutionRunLinksInput,
  setExecutionRunStatusInput,
  appendExecutionRunNoteInput,
  // Execution ADRs
  listExecutionAdrsQuery,
  getExecutionAdrParams,
  requestExecutionAdrInput,
  appendExecutionAdrOptionInput,
  approveExecutionAdrInput,
  reconcileExecutionAdrInput,
  archiveExecutionAdrInput,
  // Product ADRs
  listAdrsQuery,
  getAdrParams,
  requestAdrInput,
  appendResolutionInput,
  approveAdrInput,
  setAdrRefsInput,
} from "./schema";

export const executionRoute = new Hono()
  // Execution Plans
  .get("/plans", zValidator("query", listExecutionPlansQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listExecutionPlans(query);
    return c.json({ data });
  })
  .post("/plans", zValidator("json", draftExecutionPlanInput), async (c) => {
    const input = c.req.valid("json");
    const result = await executionPlanService().draftExecutionPlan(input);
    return c.json({ data: result }, 201);
  })
  .get("/plans/:id", zValidator("param", getExecutionPlanParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getExecutionPlan({ executionPlanId: id });
    if (!data) {
      return c.json({ error: "Execution plan not found" }, 404);
    }
    return c.json({ data });
  })
  .post("/plans/:id/approve", zValidator("param", getExecutionPlanParams), zValidator("json", approveExecutionPlanInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await executionPlanService().approveExecutionPlan({ executionPlanId: id, ...input });
    return c.json({ data: { success: true } });
  })
  .post("/plans/:id/cancel", zValidator("param", getExecutionPlanParams), zValidator("json", cancelExecutionPlanInput), async (c) => {
    const { id } = c.req.valid("param");
    await executionPlanService().cancelExecutionPlan({ executionPlanId: id });
    return c.json({ data: { success: true } });
  })
  // Execution Runs
  .get("/runs", zValidator("query", listExecutionRunsQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listExecutionRuns(query);
    return c.json({ data });
  })
  .post("/runs", zValidator("json", startExecutionRunInput), async (c) => {
    const input = c.req.valid("json");
    const result = await executionRunService().startExecutionRun(input);
    return c.json({ data: result }, 201);
  })
  .get("/runs/:id", zValidator("param", getExecutionRunParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getExecutionRun({ executionRunId: id });
    if (!data) {
      return c.json({ error: "Execution run not found" }, 404);
    }
    return c.json({ data });
  })
  .patch("/runs/:id/links", zValidator("param", getExecutionRunParams), zValidator("json", setExecutionRunLinksInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await executionRunService().setExecutionRunLinks({ executionRunId: id, ...input });
    return c.json({ data: { success: true } });
  })
  .patch("/runs/:id/status", zValidator("param", getExecutionRunParams), zValidator("json", setExecutionRunStatusInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await executionRunService().setExecutionRunStatus({ executionRunId: id, ...input });
    return c.json({ data: { success: true } });
  })
  .post("/runs/:id/notes", zValidator("param", getExecutionRunParams), zValidator("json", appendExecutionRunNoteInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await executionRunService().appendExecutionRunNote({ executionRunId: id, ...input });
    return c.json({ data: result }, 201);
  })
  // Execution ADRs
  .get("/adrs", zValidator("query", listExecutionAdrsQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listExecutionAdrs(query);
    return c.json({ data });
  })
  .post("/adrs", zValidator("json", requestExecutionAdrInput), async (c) => {
    const input = c.req.valid("json");
    const result = await executionAdrService().requestExecutionAdr(input);
    return c.json({ data: result }, 201);
  })
  .get("/adrs/:id", zValidator("param", getExecutionAdrParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getExecutionAdr({ executionAdrId: id });
    if (!data) {
      return c.json({ error: "Execution ADR not found" }, 404);
    }
    return c.json({ data });
  })
  .post("/adrs/:id/options", zValidator("param", getExecutionAdrParams), zValidator("json", appendExecutionAdrOptionInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await executionAdrService().appendExecutionAdrOption({ executionAdrId: id, ...input });
    return c.json({ data: result }, 201);
  })
  .post("/adrs/:id/approve", zValidator("param", getExecutionAdrParams), zValidator("json", approveExecutionAdrInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await executionAdrService().approveExecutionAdr({ executionAdrId: id, ...input });
    return c.json({ data: { success: true } });
  })
  .post("/adrs/:id/reconcile", zValidator("param", getExecutionAdrParams), zValidator("json", reconcileExecutionAdrInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await executionAdrService().reconcileExecutionAdr({ executionAdrId: id, ...input });
    return c.json({ data: { success: true } });
  })
  .post("/adrs/:id/archive", zValidator("param", getExecutionAdrParams), zValidator("json", archiveExecutionAdrInput), async (c) => {
    const { id } = c.req.valid("param");
    await executionAdrService().archiveExecutionAdr({ executionAdrId: id });
    return c.json({ data: { success: true } });
  })
  // Product ADRs (decisions)
  .get("/decisions", zValidator("query", listAdrsQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listAdrs(query);
    return c.json({ data });
  })
  .post("/decisions", zValidator("json", requestAdrInput), async (c) => {
    const input = c.req.valid("json");
    const result = await decisionService().requestAdr(input);
    return c.json({ data: result }, 201);
  })
  .get("/decisions/:id", zValidator("param", getAdrParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getAdr({ decisionId: id });
    if (!data) {
      return c.json({ error: "Decision not found" }, 404);
    }
    return c.json({ data });
  })
  .post("/decisions/:id/resolutions", zValidator("param", getAdrParams), zValidator("json", appendResolutionInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await decisionService().appendResolution({ decisionId: id, ...input });
    return c.json({ data: result }, 201);
  })
  .post("/decisions/:id/approve", zValidator("param", getAdrParams), zValidator("json", approveAdrInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await decisionService().approveAdr({ decisionId: id, ...input });
    return c.json({ data: { success: true } });
  })
  .patch("/decisions/:id/refs", zValidator("param", getAdrParams), zValidator("json", setAdrRefsInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await decisionService().setAdrRefs({ decisionId: id, ...input });
    return c.json({ data: result });
  });
