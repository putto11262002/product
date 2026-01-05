import { defineCommand } from "citty";
import { GetRequirementInputSchema, ListRequirementsInputSchema, type GetRequirementInput } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdKeyValue, mdCodeBlock } from "../../output";
import { printError } from "../../errors";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show a single requirement by ID or key",
  },
  args: {
    id: {
      type: "string",
      description: "Requirement ID",
      required: false,
    },
    key: {
      type: "string",
      description: "Requirement key (requires product context)",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const requirementId = args.id as string | undefined;
      const key = args.key as string | undefined;

      if (!requirementId && !key) {
        throw new Error("Either --id or --key must be provided");
      }

      let input: GetRequirementInput;

      // If key is provided, need product context
      if (key) {
        const ctx = await loadRepoProductContext();
        const productId = ctx?.context.productId;
        if (!productId) {
          throw new Error("--key requires product context (set in .product.json)");
        }

        input = {
          productId,
          key,
        };
      } else {
        input = {
          requirementId: requirementId!,
        };
      }

      const validationResult = GetRequirementInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { read } = await getServices();
      const requirement = await read.getRequirement(validationResult.data);

      if (!requirement) {
        throw new Error(`Requirement with id "${requirementId}" not found`);
      }

      mdHeading("Requirement");
      mdKeyValue([
        ["ID", requirement.id],
        ["Product ID", requirement.productId],
        ["Key", requirement.key],
        ["Kind", requirement.kind],
        ["Deprecated At", requirement.deprecatedAt ?? "-"],
        ["Created At", requirement.createdAt],
        ["Updated At", requirement.updatedAt],
      ]);

      mdHeading("Statement", 3);
      mdCodeBlock(requirement.statement);

      mdHeading("Proof Hook", 3);
      mdCodeBlock(JSON.stringify(requirement.proofHook, null, 2), "json");

      mdHeading("Failure Modes", 3);
      mdCodeBlock(JSON.stringify(requirement.failureModes, null, 2), "json");

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
