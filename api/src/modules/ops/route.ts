import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { opsNotesService } from "../../lib/services";
import { listOpsNotesQuery, initOpsNotesInput, getOpsNotesParams, appendOpsNoteEntryInput } from "./schema";

export const opsRoute = new Hono()
  .get("/", zValidator("query", listOpsNotesQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await opsNotesService().listOpsNoteEntries(query);
    return c.json({ data });
  })
  .post("/", zValidator("json", initOpsNotesInput), async (c) => {
    const input = c.req.valid("json");
    const result = await opsNotesService().initOpsNotes(input);
    return c.json({ data: result }, 201);
  })
  .post("/:id/entries", zValidator("param", getOpsNotesParams), zValidator("json", appendOpsNoteEntryInput), async (c) => {
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");
    const result = await opsNotesService().appendOpsNoteEntry({ initiativeId: id, ...input });
    return c.json({ data: result }, 201);
  });
