import { defineCommand } from "citty";
import { initCommand } from "./init";
import { metaCommand } from "./meta";
import { storiesCommand } from "./stories";
import { showCommand } from "./show";

export const buildSheetCommand = defineCommand({
  meta: {
    name: "build-sheet",
    description: "Manage build sheets",
  },
  subCommands: {
    init: initCommand,
    meta: metaCommand,
    stories: storiesCommand,
    show: showCommand,
  },
});
