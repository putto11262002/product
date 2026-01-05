import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue, mdTable, mdCodeBlock } from "../../output";
import { printError } from "../../errors";
import { GetExecutionRunInputSchema, executionRunEvents } from "@sabai/product";

type ExecutionRunEvent = typeof executionRunEvents.$inferSelect;

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show an execution run",
  },
  args: {
    "id": {
      type: "string",
      description: "Execution run ID (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        executionRunId: args.id as string,
      };

      const result = GetExecutionRunInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { read } = await getServices();
      const runData = await read.getExecutionRun(result.data);

      if (!runData) {
        mdHeading("Not Found");
        console.log(`No execution run found with ID ${result.data.executionRunId}\n`);
        process.exitCode = 1;
        return;
      }

      const { run, events } = runData;

      mdHeading("Execution Run");
      mdKeyValue([
        ["id", run.id],
        ["executionPlanId", run.executionPlanId],
        ["status", run.status],
        ["repoRef", run.repoRef ?? "-"],
        ["baseBranch", run.baseBranch ?? "-"],
        ["branchName", run.branchName ?? "-"],
        ["worktreePath", run.worktreePath ?? "-"],
        ["prUrl", run.prUrl ?? "-"],
        ["startedBy", run.startedBy ?? "-"],
        ["startedAt", run.startedAt ? new Date(run.startedAt).toISOString() : "-"],
        ["endedAt", run.endedAt ? new Date(run.endedAt).toISOString() : "-"],
      ]);

      mdHeading("Events", 3);
      if (events && events.length > 0) {
        mdTable(
          ["Type", "Actor", "Timestamp"],
          events.map((evt: ExecutionRunEvent) => [
            evt.type,
            evt.actor ?? "-",
            evt.createdAt ? new Date(evt.createdAt).toISOString() : "-",
          ])
        );

        for (const evt of events) {
          console.log(`\n#### Event: ${evt.type} (${evt.createdAt ? new Date(evt.createdAt).toISOString() : "-"})\n`);
          if (evt.bodyMarkdown) {
            mdCodeBlock(evt.bodyMarkdown, "markdown");
          }
        }
      } else {
        console.log("(none)\n");
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
