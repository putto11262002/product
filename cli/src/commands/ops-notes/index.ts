import { defineCommand } from "citty";
import { initCommand } from "./init";
import { appendCommand } from "./append";
import { listCommand } from "./list";

export const opsNotesCommand = defineCommand({
  meta: {
    name: "ops-notes",
    description: "Manage release ops notes",
  },
  subCommands: {
    init: initCommand,
    append: appendCommand,
    list: listCommand,
  },
});
