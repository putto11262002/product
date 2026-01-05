import { defineCommand } from "citty";
import { ListRequirementsInputSchema, type ListRequirementsInput } from "@sabai/product";
import { getServices } from "../../services";
import { getProductId } from "../../contextHelpers";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { productIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List requirements for a product",
  },
  args: {
    ...productIdArg,
  },
  async run({ args }) {
    try {
      const productId = await getProductId(args);

      const input = {
        productId,
        includeDeprecated: false,
      };

      const validationResult = ListRequirementsInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { read } = await getServices();
      const requirements = await read.listRequirements(validationResult.data);

      mdHeading(`Requirements (${requirements.length})`);
      if (requirements.length === 0) {
        console.log("_None._\n");
      } else {
        for (const req of requirements) {
          console.log(`### ${req.key} [${req.kind}]`);
          console.log(`${req.statement}\n`);

          if (req.deprecatedAt) {
            const dateStr = req.deprecatedAt instanceof Date
              ? req.deprecatedAt.toISOString()
              : String(req.deprecatedAt);
            console.log(`**Deprecated:** ${dateStr}\n`);
          }
        }
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
