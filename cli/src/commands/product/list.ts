import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List all products",
  },
  args: {},
  async run() {
    try {
      const { read } = await getServices();
      const products = await read.listProducts();

      mdHeading("Products");
      mdTable(
        ["ID", "Name"],
        products.map((p) => [p.id, p.name])
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
