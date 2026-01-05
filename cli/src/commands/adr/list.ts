import { defineCommand } from "citty";
import { ListAdrsInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { productIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List ADRs for a product",
  },
  args: {
    ...productIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const productId = args["product-id"] ?? ctx?.context.productId;

      if (!productId) {
        throw new Error("--product-id is required (or set in .product.json)");
      }

      const input = {
        productId,
      };

      const validationResult = ListAdrsInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { read } = await getServices();
      const adrs = await read.listAdrs(validationResult.data);

      mdHeading("ADRs");
      mdTable(
        ["ID", "Key", "Title", "Status"],
        adrs.map((adr) => [adr.id, adr.key, adr.title, adr.status]),
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
