import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { workflowService, readService } from "../../lib/services";
import {
  listWorkflowsQuery,
  getWorkflowParams,
  upsertWorkflowInput,
  setWorkflowStatusInput,
  publishWorkflowCardInput,
} from "./schema";

export const workflowsRoute = new Hono()
  .get("/", zValidator("query", listWorkflowsQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listWorkflows(query);
    return c.json({ data });
  })
  .post("/", zValidator("json", upsertWorkflowInput), async (c) => {
    const input = c.req.valid("json");
    const result = await workflowService().upsertWorkflow(input);
    return c.json({ data: result });
  })
  .get("/:id", zValidator("param", getWorkflowParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getWorkflow({ workflowId: id });
    if (!data) {
      return c.json({ error: "Workflow not found" }, 404);
    }
    return c.json({ data });
  })
  .patch("/:id/status", zValidator("param", getWorkflowParams), zValidator("json", setWorkflowStatusInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await workflowService().setWorkflowStatus({ workflowId: id, status: input.status });
    return c.json({ data: { success: true } });
  })
  .post("/:id/cards", zValidator("param", getWorkflowParams), zValidator("json", publishWorkflowCardInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await workflowService().publishWorkflowCard({ workflowId: id, ...input });
    return c.json({ data: result }, 201);
  });
