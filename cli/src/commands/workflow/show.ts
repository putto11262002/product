import { defineCommand } from "citty";
import { GetWorkflowInputSchema, type GetWorkflowInput } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue, mdTable, mdList, formatValue } from "../../output";
import { printError } from "../../errors";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show workflow details",
  },
  args: {
    id: {
      type: "string",
      description: "Workflow ID",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const { read } = await getServices();

      // Validate input
      const input = {
        workflowId: args.id,
      };

      const validationResult = GetWorkflowInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const result = await read.getWorkflow(validationResult.data);

      if (!result) {
        console.log("Workflow not found\n");
        process.exitCode = 1;
        return;
      }

      const { workflow, activeCard } = result;

      mdHeading(`Workflow: ${workflow.key}`);

      mdKeyValue([
        ["id", workflow.id],
        ["key", workflow.key],
        ["name", workflow.name],
        ["status", workflow.status],
      ]);

      if (activeCard) {
        mdHeading("Card", 3);
        mdKeyValue([
          ["version", String(activeCard.version)],
          ["summary", activeCard.summary ?? "-"],
        ]);

        if (activeCard.steps && activeCard.steps.length > 0) {
          mdHeading("Steps", 3);
          const stepRows = activeCard.steps.map((step: any) => [
            String(step.stepNumber ?? "-"),
            step.title ?? "-",
            step.description ?? "-",
            formatValue(step.requirementKeys ?? []),
          ]);
          mdTable(["#", "title", "description", "requirements"], stepRows);
        }
      } else {
        console.log("(no active card)\n");
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
