import { defineCommand } from "citty";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { ListExecutionPlansInputSchema } from "@sabai/product";
import { sliceIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List execution plans",
  },
  args: {
    ...sliceIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const sliceId = (args["slice-id"] as string | undefined);

      if (!sliceId) {
        throw new Error("--slice-id is required");
      }

      const input = {
        sliceId,
      };

      const result = ListExecutionPlansInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { read } = await getServices();
      const plans = await read.listExecutionPlans(result.data);

      mdHeading(`Execution Plans (${plans.length})`);
      mdTable(
        ["ID", "Title", "Status", "Created At"],
        plans.map((p) => [
          p.id,
          p.title,
          p.status,
          p.createdAt ? new Date(p.createdAt).toISOString() : "-",
        ])
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
