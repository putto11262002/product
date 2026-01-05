import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";

export const cancelCommand = defineCommand({
  meta: {
    name: "cancel",
    description: "Cancel an execution plan",
  },
  args: {
    "id": {
      type: "string",
      description: "Execution plan ID (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const executionPlanId = args.id as string;

      const { executionPlan } = await getServices();
      await executionPlan.cancelExecutionPlan({
        executionPlanId,
      });

      mdHeading("Execution Plan Canceled");
      mdKeyValue([
        ["executionPlanId", executionPlanId],
        ["status", "canceled"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
