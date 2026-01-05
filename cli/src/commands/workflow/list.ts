import { defineCommand } from "citty";
import { ListWorkflowsInputSchema, type ListWorkflowsInput } from "@sabai/product";
import { getServices } from "../../services";
import { getInitiativeId } from "../../contextHelpers";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { initiativeIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List workflows for an initiative",
  },
  args: {
    ...initiativeIdArg,
  },
  async run({ args }) {
    try {
      const { read } = await getServices();

      const initiativeId = await getInitiativeId(args);

      // Validate input
      const input = {
        initiativeId,
      };

      const validationResult = ListWorkflowsInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const workflows = await read.listWorkflows(validationResult.data);

      mdHeading(`Workflows (${workflows.length})`);

      if (workflows.length === 0) {
        console.log("(none)\n");
        process.exitCode = 0;
        return;
      }

      const rows = workflows.map((w) => [w.id, w.key, w.name, w.status]);
      mdTable(["id", "key", "name", "status"], rows);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
