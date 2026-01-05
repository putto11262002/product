import { defineCommand } from "citty";
import { setCommand } from "./set";

export const outcomeCommand = defineCommand({
  meta: {
    name: "outcome",
    description: "Outcome management commands",
  },
  subCommands: {
    set: setCommand,
  },
});
