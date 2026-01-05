import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue, mdCodeBlock } from "../../output";
import { printError } from "../../errors";
import { GetExecutionPlanInputSchema } from "@sabai/product";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show an execution plan",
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
      const input = {
        executionPlanId: args.id as string,
      };

      const result = GetExecutionPlanInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { read } = await getServices();
      const plan = await read.getExecutionPlan(result.data);

      if (!plan) {
        mdHeading("Not Found");
        console.log(`No execution plan found with ID ${result.data.executionPlanId}\n`);
        process.exitCode = 1;
        return;
      }

      mdHeading("Execution Plan");
      mdKeyValue([
        ["id", plan.id],
        ["sliceId", plan.sliceId],
        ["title", plan.title],
        ["status", plan.status],
        ["supersedesExecutionPlanId", plan.supersedesExecutionPlanId ?? "-"],
        ["createdBy", plan.createdBy ?? "-"],
        ["approvedBy", plan.approvedBy ?? "-"],
        ["createdAt", plan.createdAt ? new Date(plan.createdAt).toISOString() : "-"],
        ["approvedAt", plan.approvedAt ? new Date(plan.approvedAt).toISOString() : "-"],
      ]);

      mdHeading("Plan", 3);
      mdCodeBlock(plan.planMarkdown, "markdown");

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
