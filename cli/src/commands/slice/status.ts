import { defineCommand } from "citty";
import { SetSliceStatusInputSchema, type SetSliceStatusInput } from "@sabai/product";
import { getServices } from "../../services";
import { printError } from "../../errors";
import { mdHeading } from "../../output";

export const statusCommand = defineCommand({
  meta: {
    name: "status",
    description: "Update slice status",
  },
  args: {
    id: {
      type: "string",
      description: "Slice ID (required)",
      required: true,
    },
    status: {
      type: "string",
      description: "Status: planned|active|shipped|deprecated (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        sliceId: args.id,
        status: args.status,
      };

      const validationResult = SetSliceStatusInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      await services.slice.setSliceStatus(validationResult.data);

      mdHeading("Slice Status Updated");
      console.log(`Slice ${args.id} status set to: ${args.status}\n`);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
