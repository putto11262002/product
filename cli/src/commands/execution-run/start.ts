import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { StartExecutionRunInputSchema } from "@sabai/product";

export const startCommand = defineCommand({
  meta: {
    name: "start",
    description: "Start an execution run",
  },
  args: {
    "execution-plan-id": {
      type: "string",
      description: "Execution plan ID (required)",
      required: true,
    },
    "repo-ref": {
      type: "string",
      description: "Repository reference",
      required: false,
    },
    "base-branch": {
      type: "string",
      description: "Base branch name",
      required: false,
    },
    "branch-name": {
      type: "string",
      description: "Feature branch name",
      required: false,
    },
    "worktree-path": {
      type: "string",
      description: "Git worktree path",
      required: false,
    },
    "pr-url": {
      type: "string",
      description: "Pull request URL",
      required: false,
    },
    "started-by": {
      type: "string",
      description: "Starter name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const input = {
        executionPlanId: args["execution-plan-id"] as string,
        repoRef: args["repo-ref"] as string | undefined,
        baseBranch: args["base-branch"] as string | undefined,
        branchName: args["branch-name"] as string | undefined,
        worktreePath: args["worktree-path"] as string | undefined,
        prUrl: args["pr-url"] as string | undefined,
        startedBy: args["started-by"] as string | undefined,
      };

      const result = StartExecutionRunInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionRun } = await getServices();
      const runResult = await executionRun.startExecutionRun(result.data);

      mdHeading("Execution Run Started");
      mdKeyValue([
        ["executionRunId", runResult.executionRunId],
        ["executionPlanId", result.data.executionPlanId],
        ["status", "active"],
        ["repoRef", result.data.repoRef ?? "-"],
        ["baseBranch", result.data.baseBranch ?? "-"],
        ["branchName", result.data.branchName ?? "-"],
        ["worktreePath", result.data.worktreePath ?? "-"],
        ["prUrl", result.data.prUrl ?? "-"],
        ["startedBy", result.data.startedBy ?? "-"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
