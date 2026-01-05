import { defineCommand } from "citty";
import { CreateRequirementInputSchema, type CreateRequirementInput } from "@sabai/product";
import { getServices } from "../../services";
import { getProductId } from "../../contextHelpers";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { productIdArg } from "../../args";

export const createCommand = defineCommand({
  meta: {
    name: "create",
    description: "Create a new requirement (FR/NFR) with auto-generated key",
  },
  args: {
    ...productIdArg,
    kind: {
      type: "string",
      description: "Kind: FR|NFR",
      required: true,
    },
    statement: {
      type: "string",
      description: "Requirement statement",
      required: true,
    },
    deprecated: {
      type: "boolean",
      description: "Mark as deprecated",
      default: false,
    },
  },
  async run({ args }) {
    try {
      const productId = await getProductId(args);

      const kind = args.kind as string;
      if (kind !== "FR" && kind !== "NFR") {
        throw new Error("--kind must be either FR or NFR");
      }

      const input: CreateRequirementInput = {
        productId,
        kind: kind as "FR" | "NFR",
        statement: args.statement as string,
        deprecatedAt: args.deprecated ? new Date() : undefined,
      };

      const validationResult = CreateRequirementInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { product } = await getServices();
      const result = await product.createRequirement(validationResult.data);

      mdHeading("Requirement Created");
      mdKeyValue([
        ["key", result.key],
        ["requirementId", result.requirementId],
        ["kind", validationResult.data.kind],
        ["deprecated", validationResult.data.deprecatedAt ? "Yes" : "No"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
