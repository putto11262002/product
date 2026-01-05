import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { sliceService, readService } from "../../lib/services";
import {
  listSlicesQuery,
  getSliceParams,
  upsertSliceInput,
  setSliceStatusInput,
  setSliceInclusionsInput,
} from "./schema";

export const slicesRoute = new Hono()
  .get("/", zValidator("query", listSlicesQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listSlices(query);
    return c.json({ data });
  })
  .post("/", zValidator("json", upsertSliceInput), async (c) => {
    const input = c.req.valid("json");
    const result = await sliceService().upsertSlice(input);
    return c.json({ data: result });
  })
  .get("/:id", zValidator("param", getSliceParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().getSlice({ sliceId: id });
    if (!data) {
      return c.json({ error: "Slice not found" }, 404);
    }
    return c.json({ data });
  })
  .patch("/:id/status", zValidator("param", getSliceParams), zValidator("json", setSliceStatusInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    await sliceService().setSliceStatus({ sliceId: id, status: input.status });
    return c.json({ data: { success: true } });
  })
  .patch("/:id/inclusions", zValidator("param", getSliceParams), zValidator("json", setSliceInclusionsInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await sliceService().setSliceInclusions({ sliceId: id, ...input });
    return c.json({ data: result });
  });
