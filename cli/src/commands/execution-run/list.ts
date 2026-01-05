import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { ListExecutionRunsInputSchema } from "@sabai/product";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List execution runs",
  },
  args: {
    "execution-plan-id": {
      type: "string",
      description: "Filter by execution plan ID (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        executionPlanId: args["execution-plan-id"] as string,
      };

      const result = ListExecutionRunsInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { read } = await getServices();
      const runs = await read.listExecutionRuns(result.data);

      mdHeading(`Execution Runs (${runs.length})`);
      mdTable(
        ["ID", "Status", "Branch", "PR URL", "Started At"],
        runs.map((run) => [
          run.id,
          run.status,
          run.branchName ?? "-",
          run.prUrl ?? "-",
          run.startedAt ? new Date(run.startedAt).toISOString() : "-",
        ])
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
