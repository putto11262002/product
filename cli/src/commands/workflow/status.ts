import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading } from "../../output";
import { printError } from "../../errors";

export const statusCommand = defineCommand({
  meta: {
    name: "status",
    description: "Set workflow status",
  },
  args: {
    id: {
      type: "string",
      description: "Workflow ID",
      required: true,
    },
    status: {
      type: "string",
      description: "Status: stub|active|shipped|deprecated",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const { workflow } = await getServices();

      const validStatuses = ["stub", "active", "shipped", "deprecated"];
      const status = args.status as string;
      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status: ${status}. Must be one of: ${validStatuses.join(", ")}`);
      }

      await workflow.setWorkflowStatus({
        workflowId: args.id as string,
        status: status as "stub" | "active" | "shipped" | "deprecated",
      });

      mdHeading("Workflow Status Updated");
      console.log(`Status set to: ${status}\n`);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
