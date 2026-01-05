import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { ApproveExecutionPlanInputSchema } from "@sabai/product";

export const approveCommand = defineCommand({
  meta: {
    name: "approve",
    description: "Approve an execution plan",
  },
  args: {
    "id": {
      type: "string",
      description: "Execution plan ID (required)",
      required: true,
    },
    "approved-by": {
      type: "string",
      description: "Approver name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const input = {
        executionPlanId: args.id as string,
        approvedBy: args["approved-by"] as string | undefined,
      };

      const result = ApproveExecutionPlanInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionPlan } = await getServices();
      await executionPlan.approveExecutionPlan(result.data);

      mdHeading("Execution Plan Approved");
      mdKeyValue([
        ["executionPlanId", result.data.executionPlanId],
        ["status", "approved"],
        ["approvedBy", result.data.approvedBy ?? "-"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
