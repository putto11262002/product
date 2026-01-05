import { defineCommand } from "citty";
import { requestCommand } from "./request";
import { optionCommand } from "./option";
import { approveCommand } from "./approve";
import { reconcileCommand } from "./reconcile";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const executionAdrCommand = defineCommand({
  meta: {
    name: "execution-adr",
    description: "Manage execution ADRs",
  },
  subCommands: {
    request: requestCommand,
    option: optionCommand,
    approve: approveCommand,
    reconcile: reconcileCommand,
    list: listCommand,
    show: showCommand,
  },
});
