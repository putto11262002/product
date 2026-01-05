import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { ListExecutionAdrsInputSchema } from "@sabai/product";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List execution ADRs",
  },
  args: {
    "build-sheet-id": {
      type: "string",
      description: "Filter by build sheet ID (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        buildSheetId: args["build-sheet-id"] as string,
      };

      const result = ListExecutionAdrsInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { read } = await getServices();
      const adrs = await read.listExecutionAdrs(result.data);

      mdHeading(`Execution ADRs (${adrs.length})`);
      mdTable(
        ["ID", "Key", "Title", "Status"],
        adrs.map((adr) => [
          adr.id,
          adr.key,
          adr.title,
          adr.status,
        ])
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
