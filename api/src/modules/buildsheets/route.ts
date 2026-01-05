import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { buildSheetService, readService } from "../../lib/services";
import {
  getBuildSheetQuery,
  initBuildSheetInput,
  setBuildSheetMetaInput,
  setBuildSheetStoriesInput,
} from "./schema";

export const buildsheetsRoute = new Hono()
  .get("/", zValidator("query", getBuildSheetQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().getBuildSheet({ sliceId: query.sliceId });
    if (!data) {
      return c.json({ error: "Build sheet not found" }, 404);
    }
    return c.json({ data });
  })
  .post("/", zValidator("json", initBuildSheetInput), async (c) => {
    const input = c.req.valid("json");
    const result = await buildSheetService().initBuildSheet(input);
    return c.json({ data: result }, 201);
  })
  .post("/meta", zValidator("json", setBuildSheetMetaInput), async (c) => {
    const input = c.req.valid("json");
    await buildSheetService().setBuildSheetMeta(input);
    return c.json({ data: { success: true } });
  })
  .post(
    "/stories",
    zValidator("json", setBuildSheetStoriesInput),
    async (c) => {
      const input = c.req.valid("json");
      const result = await buildSheetService().setBuildSheetStories(input);
      return c.json({ data: result });
    },
  );
