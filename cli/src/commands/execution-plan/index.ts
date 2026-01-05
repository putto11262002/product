import { defineCommand } from "citty";
import { draftCommand } from "./draft";
import { approveCommand } from "./approve";
import { cancelCommand } from "./cancel";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const executionPlanCommand = defineCommand({
  meta: {
    name: "execution-plan",
    description: "Manage execution plans",
  },
  subCommands: {
    draft: draftCommand,
    approve: approveCommand,
    cancel: cancelCommand,
    list: listCommand,
    show: showCommand,
  },
});
