import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { EndExecutionRunInputSchema } from "@sabai/product";

export const endCommand = defineCommand({
  meta: {
    name: "end",
    description: "End an execution run",
  },
  args: {
    "execution-run-id": {
      type: "string",
      description: "Execution run ID (required)",
      required: true,
    },
    "status": {
      type: "string",
      description: "Status: active|merged|closed|canceled (required)",
      required: true,
    },
    "actor": {
      type: "string",
      description: "Actor name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const input = {
        executionRunId: args["execution-run-id"] as string,
        status: args.status as "active" | "merged" | "closed" | "canceled",
        actor: args.actor as string | undefined,
      };

      const result = EndExecutionRunInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionRun } = await getServices();
      await executionRun.endExecutionRun(result.data);

      mdHeading("Execution Run Ended");
      mdKeyValue([
        ["executionRunId", result.data.executionRunId],
        ["status", result.data.status],
        ["actor", result.data.actor ?? "-"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
