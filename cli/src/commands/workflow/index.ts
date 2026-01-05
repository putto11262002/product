import { defineCommand } from "citty";
import { upsertCommand } from "./upsert";
import { statusCommand } from "./status";
import { publishCommand } from "./publish";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const workflowCommand = defineCommand({
  meta: {
    name: "workflow",
    description: "Manage workflows",
  },
  subCommands: {
    upsert: upsertCommand,
    status: statusCommand,
    publish: publishCommand,
    list: listCommand,
    show: showCommand,
  },
});
