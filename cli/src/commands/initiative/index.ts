import { defineCommand } from "citty";
import { initCommand } from "./init";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const initiativeCommand = defineCommand({
  meta: {
    name: "initiative",
    description: "Initiative management commands",
  },
  subCommands: {
    init: initCommand,
    list: listCommand,
    show: showCommand,
  },
});
