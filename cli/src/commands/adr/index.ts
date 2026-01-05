import { defineCommand } from "citty";
import { requestCommand } from "./request";
import { resolutionCommand } from "./resolution";
import { approveCommand } from "./approve";
import { refsCommand } from "./refs";
import { listCommand } from "./list";
import { showCommand } from "./show";

export const adrCommand = defineCommand({
  meta: {
    name: "adr",
    description: "Manage ADRs (Architectural Decision Records)",
  },
  subCommands: {
    request: requestCommand,
    resolution: resolutionCommand,
    approve: approveCommand,
    refs: refsCommand,
    list: listCommand,
    show: showCommand,
  },
});
