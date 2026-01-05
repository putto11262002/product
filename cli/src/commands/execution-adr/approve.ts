import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { readMarkdownFile } from "../../file";
import { ApproveExecutionAdrInputSchema } from "@sabai/product";

export const approveCommand = defineCommand({
  meta: {
    name: "approve",
    description: "Approve an execution ADR",
  },
  args: {
    "execution-adr-id": {
      type: "string",
      description: "Execution ADR ID (required)",
      required: true,
    },
    "approved-option-id": {
      type: "string",
      description: "Option to approve (required)",
      required: true,
    },
    "approved-by": {
      type: "string",
      description: "Approver name",
      required: false,
    },
    "decision": {
      type: "string",
      description: "Decision rationale markdown",
      required: false,
    },
    "decision-file": {
      type: "string",
      description: "Decision from markdown file",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const executionAdrId = args["execution-adr-id"] as string;
      const approvedOptionId = args["approved-option-id"] as string;
      const approvedBy = args["approved-by"] as string | undefined;

      let decisionMarkdown = args.decision as string | undefined;
      const decisionFile = args["decision-file"] as string | undefined;

      if (decisionFile) {
        decisionMarkdown = await readMarkdownFile(decisionFile);
      }

      const input = {
        executionAdrId,
        approvedOptionId,
        approvedBy,
        decisionMarkdown,
      };

      const result = ApproveExecutionAdrInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionAdr } = await getServices();
      await executionAdr.approveExecutionAdr(result.data);

      mdHeading("Execution ADR Approved");
      mdKeyValue([
        ["executionAdrId", result.data.executionAdrId],
        ["approvedOptionId", result.data.approvedOptionId],
        ["approvedBy", result.data.approvedBy ?? "-"],
        ["status", "approved"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
