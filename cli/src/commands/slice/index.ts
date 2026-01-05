import { defineCommand } from "citty";
import { upsertCommand } from "./upsert";
import { statusCommand } from "./status";
import { inclusionsCommand } from "./inclusions";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const sliceCommand = defineCommand({
  meta: {
    name: "slice",
    description: "Slice management commands",
  },
  subCommands: {
    upsert: upsertCommand,
    status: statusCommand,
    inclusions: inclusionsCommand,
    list: listCommand,
    show: showCommand,
  },
});
