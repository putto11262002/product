import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";

export const reconcileCommand = defineCommand({
  meta: {
    name: "reconcile",
    description: "Reconcile an execution ADR",
  },
  args: {
    "execution-adr-id": {
      type: "string",
      description: "Execution ADR ID (required)",
      required: true,
    },
    "reconciled-by": {
      type: "string",
      description: "Reconciler name",
      required: false,
    },
    "reconciled-ref": {
      type: "string",
      description: "Reference (commit, PR, etc.)",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const executionAdrId = args["execution-adr-id"] as string;
      const reconciledBy = args["reconciled-by"] as string | undefined;
      const reconciledRef = args["reconciled-ref"] as string | undefined;

      const { executionAdr } = await getServices();
      await executionAdr.reconcileExecutionAdr({
        executionAdrId,
        reconciledBy,
        reconciledRef,
      });

      mdHeading("Execution ADR Reconciled");
      mdKeyValue([
        ["executionAdrId", executionAdrId],
        ["reconciledBy", reconciledBy ?? "-"],
        ["reconciledRef", reconciledRef ?? "-"],
        ["status", "reconciled"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
