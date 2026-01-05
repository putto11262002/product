import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { productService, readService } from "../../lib/services";
import {
  listInitiativesQuery,
  getInitiativeParams,
  initInitiativeInput,
  setOutcomesInput,
  setInitiativeRequirementTargetsInput,
} from "./schema";

export const initiativesRoute = new Hono()
  .get("/", zValidator("query", listInitiativesQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listInitiatives(query);
    return c.json({ data });
  })
  .post("/", zValidator("json", initInitiativeInput), async (c) => {
    const input = c.req.valid("json");
    const result = await productService().initInitiative(input);
    return c.json({ data: result }, 201);
  })
  .get("/:id", zValidator("param", getInitiativeParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getInitiativeLayer1({ initiativeId: id });
    if (!data) {
      return c.json({ error: "Initiative not found" }, 404);
    }
    return c.json({ data });
  })
  .post("/:id/outcomes", zValidator("param", getInitiativeParams), zValidator("json", setOutcomesInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    if (input.initiativeId !== id) {
      return c.json({ error: "Initiative ID mismatch" }, 400);
    }
    const result = await productService().setOutcomes(input);
    return c.json({ data: result });
  })
  .post("/:id/targets", zValidator("param", getInitiativeParams), zValidator("json", setInitiativeRequirementTargetsInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    if (input.initiativeId !== id) {
      return c.json({ error: "Initiative ID mismatch" }, 400);
    }
    const result = await productService().setInitiativeRequirementTargets(input);
    return c.json({ data: result });
  });
