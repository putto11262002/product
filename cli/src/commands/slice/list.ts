import { defineCommand } from "citty";
import { ListSlicesInputSchema, type ListSlicesInput } from "@sabai/product";
import { getServices } from "../../services";
import { getInitiativeId } from "../../contextHelpers";
import { printError } from "../../errors";
import { mdHeading, mdTable } from "../../output";
import { initiativeIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List slices for an initiative",
  },
  args: {
    ...initiativeIdArg,
  },
  async run({ args }) {
    try {
      const initiativeId = await getInitiativeId(args);

      const input = {
        initiativeId,
      };

      const validationResult = ListSlicesInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const slices = await services.read.listSlices(validationResult.data);

      mdHeading(`Slices (${slices.length})`);
      mdTable(
        ["ID", "Key", "Status"],
        slices.map((s) => [s.id, s.key, s.status])
      );

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
