import { defineCommand } from "citty";
import { UpsertRequirementInputSchema, type UpsertRequirementInput } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { productIdArg } from "../../args";

export const upsertCommand = defineCommand({
  meta: {
    name: "upsert",
    description: "Upsert a requirement (FR/NFR)",
  },
  args: {
    ...productIdArg,
    key: {
      type: "string",
      description: "Requirement key",
      required: true,
    },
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
      const ctx = await loadRepoProductContext();
      const productId = args["product-id"] as string | undefined ?? ctx?.context.productId;
      if (!productId) {
        throw new Error("--product-id is required (or set in .product.json)");
      }

      const kind = args.kind as string;
      if (kind !== "FR" && kind !== "NFR") {
        throw new Error("--kind must be either FR or NFR");
      }

      const input = {
        productId,
        requirement: {
          key: args.key as string,
          kind: kind as "FR" | "NFR",
          statement: args.statement as string,
          proofHook: {},
          failureModes: [],
          deprecatedAt: args.deprecated ? new Date() : undefined,
        },
      };

      const validationResult = UpsertRequirementInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { product } = await getServices();
      const result = await product.upsertRequirement(validationResult.data);

      mdHeading("Upserted Requirement");
      mdKeyValue([
        ["requirementId", result.requirementId],
        ["key", validationResult.data.requirement.key],
        ["kind", validationResult.data.requirement.kind],
        ["deprecated", validationResult.data.requirement.deprecatedAt ? "Yes" : "No"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
