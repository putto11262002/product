import { defineCommand } from "citty";
import { createCommand } from "./create";
import { upsertCommand } from "./upsert";
import { targetCommand } from "./target";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const requirementCommand = defineCommand({
  meta: {
    name: "requirement",
    description: "Manage requirements (FR/NFR)",
  },
  subCommands: {
    create: createCommand,
    upsert: upsertCommand,
    target: targetCommand,
    list: listCommand,
    show: showCommand,
  },
});
