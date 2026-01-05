import { defineCommand } from "citty";
import { GetSliceInputSchema, type GetSliceInput } from "@sabai/product";
import { getServices } from "../../services";
import { printError } from "../../errors";
import { mdHeading, mdKeyValue, mdList } from "../../output";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show detailed slice information",
  },
  args: {
    id: {
      type: "string",
      description: "Slice ID (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        sliceId: args.id,
      };

      const validationResult = GetSliceInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const result = await services.read.getSlice(validationResult.data);

      if (!result) {
        throw new Error(`Slice not found: ${args.id}`);
      }

      const { slice, requirementKeys, workflowStepIds } = result;

      mdHeading(`Slice: ${slice.key}`);

      mdKeyValue([
        ["ID", slice.id],
        ["Key", slice.key],
        ["Status", slice.status],
        ["Maturity Tag", slice.maturityTag ?? "-"],
        ["Demo", slice.demo ?? "-"],
      ]);

      if (slice.exclusions && slice.exclusions.length > 0) {
        mdHeading("Exclusions", 3);
        mdList(slice.exclusions as string[]);
      }

      if (slice.dod && slice.dod.length > 0) {
        mdHeading("Definition of Done", 3);
        mdList(slice.dod as string[]);
      }

      if (requirementKeys.length > 0) {
        mdHeading("Included Requirements", 3);
        mdList(requirementKeys);
      }

      if (workflowStepIds.length > 0) {
        mdHeading("Included Workflow Steps", 3);
        mdList(workflowStepIds);
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
