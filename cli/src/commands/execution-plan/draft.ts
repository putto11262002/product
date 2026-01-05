import { defineCommand } from "citty";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { readMarkdownFile } from "../../file";
import { DraftExecutionPlanInputSchema } from "@sabai/product";
import { sliceIdArg } from "../../args";

export const draftCommand = defineCommand({
  meta: {
    name: "draft",
    description: "Draft an execution plan",
  },
  args: {
    ...sliceIdArg,
    "title": {
      type: "string",
      description: "Plan title (required)",
      required: true,
    },
    "plan": {
      type: "string",
      description: "Plan markdown content",
      required: false,
    },
    "plan-file": {
      type: "string",
      description: "Plan from markdown file (required if no --plan)",
      required: false,
    },
    "supersedes-id": {
      type: "string",
      description: "ID of plan this supersedes",
      required: false,
    },
    "created-by": {
      type: "string",
      description: "Creator name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const sliceId = (args["slice-id"] as string | undefined);

      if (!sliceId) {
        throw new Error("--slice-id is required");
      }

      const title = args.title as string;

      let planMarkdown = args.plan as string | undefined;
      const planFile = args["plan-file"] as string | undefined;

      if (!planMarkdown && !planFile) {
        throw new Error("Either --plan or --plan-file is required");
      }

      if (planFile) {
        planMarkdown = await readMarkdownFile(planFile);
      }

      const supersedesExecutionPlanId = args["supersedes-id"] as string | undefined;
      const createdBy = args["created-by"] as string | undefined;

      const input = {
        sliceId,
        title,
        planMarkdown: planMarkdown!,
        supersedesExecutionPlanId,
        createdBy,
      };

      const result = DraftExecutionPlanInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionPlan } = await getServices();
      const draftResult = await executionPlan.draftExecutionPlan(result.data);

      mdHeading("Execution Plan Drafted");
      mdKeyValue([
        ["executionPlanId", draftResult.executionPlanId],
        ["sliceId", sliceId],
        ["title", title],
        ["status", "draft"],
        ["createdBy", createdBy ?? "-"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
