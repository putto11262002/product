import { defineCommand } from "citty";
import { SetAdrRefsInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { toArray } from "../../file";
import { workflowIdArg, sliceIdArg } from "../../args";

export const refsCommand = defineCommand({
  meta: {
    name: "refs",
    description: "Set references linking an ADR to other entities",
  },
  args: {
    "decision-id": {
      type: "string",
      description: "Decision/ADR ID",
      required: true,
    },
    "brief-id": {
      type: "string",
      description: "Link to product brief (repeatable)",
      required: false,
    },
    "requirement-id": {
      type: "string",
      description: "Link to requirement (repeatable)",
      required: false,
    },
    ...workflowIdArg,
    ...sliceIdArg,
    "build-sheet-id": {
      type: "string",
      description: "Link to build sheet (repeatable)",
      required: false,
    },
  },
  async run({ args }) {
    try {
      // Build refs array - each ref should have exactly one target
      const refs = [
        ...toArray(args["brief-id"]).map((id) => ({
          productBriefId: id,
        })),
        ...toArray(args["requirement-id"]).map((id) => ({
          requirementId: id,
        })),
        ...toArray(args["workflow-id"]).map((id) => ({
          workflowId: id,
        })),
        ...toArray(args["slice-id"]).map((id) => ({
          sliceId: id,
        })),
        ...toArray(args["build-sheet-id"]).map((id) => ({
          buildSheetId: id,
        })),
      ];

      const input = {
        decisionId: args["decision-id"],
        refs,
      };

      const validationResult = SetAdrRefsInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { decision } = await getServices();
      const result = await decision.setAdrRefs(validationResult.data);

      mdHeading("ADR References Set");
      mdKeyValue([
        ["decisionId", validationResult.data.decisionId],
        ["refs", String(result.refs)],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
