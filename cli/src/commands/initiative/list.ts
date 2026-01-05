import { defineCommand } from "citty";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { printError } from "../../errors";
import { mdHeading, mdTable } from "../../output";
import { ListInitiativesInputSchema, type ListInitiativesInput } from "@sabai/product";
import { productIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List initiatives for a product",
  },
  args: {
    ...productIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const productId = (args["product-id"] as string | undefined) ?? ctx?.context.productId;

      if (!productId) {
        throw new Error("--product-id is required (or set in .product.json)");
      }

      const input = { productId };
      const validationResult = ListInitiativesInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const initiatives = await services.read.listInitiatives(validationResult.data);

      mdHeading(`Initiatives (${initiatives.length})`);
      mdTable(
        ["ID", "Key", "Name", "Status"],
        initiatives.map((i) => [i.id, i.key, i.name, i.status])
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
