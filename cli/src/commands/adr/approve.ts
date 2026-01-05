import { defineCommand } from "citty";
import { ApproveAdrInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";

export const approveCommand = defineCommand({
  meta: {
    name: "approve",
    description: "Approve an ADR with a selected resolution",
  },
  args: {
    "decision-id": {
      type: "string",
      description: "Decision/ADR ID",
      required: true,
    },
    "approved-resolution-id": {
      type: "string",
      description: "Resolution to approve",
      required: true,
    },
    "approved-by": {
      type: "string",
      description: "Approver name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const input = {
        decisionId: args["decision-id"],
        approvedResolutionId: args["approved-resolution-id"],
        ...(args["approved-by"] && { approvedBy: args["approved-by"] }),
      };

      const validationResult = ApproveAdrInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { decision } = await getServices();
      await decision.approveAdr(validationResult.data);

      mdHeading("ADR Approved");
      mdKeyValue([
        ["decisionId", validationResult.data.decisionId],
        ["approvedResolutionId", validationResult.data.approvedResolutionId],
        ["approvedBy", validationResult.data.approvedBy],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
