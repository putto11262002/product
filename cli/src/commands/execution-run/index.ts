import { defineCommand } from "citty";
import { startCommand } from "./start";
import { eventCommand } from "./event";
import { endCommand } from "./end";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const executionRunCommand = defineCommand({
  meta: {
    name: "execution-run",
    description: "Manage execution runs",
  },
  subCommands: {
    start: startCommand,
    event: eventCommand,
    end: endCommand,
    list: listCommand,
    show: showCommand,
  },
});
