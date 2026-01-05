import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { productService, readService } from "../../lib/services";
import { listRequirementsQuery, getRequirementParams, upsertRequirementInput } from "./schema";

export const requirementsRoute = new Hono()
  .get("/", zValidator("query", listRequirementsQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listRequirements(query);
    return c.json({ data });
  })
  .post("/", zValidator("json", upsertRequirementInput), async (c) => {
    const input = c.req.valid("json");
    const result = await productService().upsertRequirement(input);
    return c.json({ data: result });
  })
  .get("/:id", zValidator("param", getRequirementParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getRequirement({ requirementId: id });
    if (!data) {
      return c.json({ error: "Requirement not found" }, 404);
    }
    return c.json({ data });
  });
