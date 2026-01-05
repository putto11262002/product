import { defineCommand } from "citty";
import { SetSliceInclusionsInputSchema, type SetSliceInclusionsInput } from "@sabai/product";
import { getServices } from "../../services";
import { printError } from "../../errors";
import { mdHeading, mdKeyValue } from "../../output";
import { toArray } from "../../file";

export const inclusionsCommand = defineCommand({
  meta: {
    name: "inclusions",
    description: "Set slice inclusions (requirements and workflow steps)",
  },
  args: {
    id: {
      type: "string",
      description: "Slice ID (required)",
      required: true,
    },
    "requirement-key": {
      type: "string",
      description: "Include requirement by key (repeatable)",
    },
    "workflow-step-id": {
      type: "string",
      description: "Include workflow step by ID (repeatable)",
    },
  },
  async run({ args }) {
    try {
      const input = {
        sliceId: args.id,
        requirementKeys: toArray(args["requirement-key"] as string | string[] | undefined),
        workflowStepIds: toArray(args["workflow-step-id"] as string | string[] | undefined),
      };

      const validationResult = SetSliceInclusionsInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const result = await services.slice.setSliceInclusions(validationResult.data);

      mdHeading("Slice Inclusions Updated");
      mdKeyValue([
        ["Requirements", String(result.requirements)],
        ["Workflow Steps", String(result.workflowSteps)],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
