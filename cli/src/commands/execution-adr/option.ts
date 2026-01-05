import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { readMarkdownFile, toArray } from "../../file";
import { AddExecutionAdrOptionInputSchema } from "@sabai/product";

export const optionCommand = defineCommand({
  meta: {
    name: "option",
    description: "Add an option to an execution ADR",
  },
  args: {
    "execution-adr-id": {
      type: "string",
      description: "Execution ADR ID (required)",
      required: true,
    },
    "key": {
      type: "string",
      description: "Option key (required)",
      required: true,
    },
    "title": {
      type: "string",
      description: "Option title (required)",
      required: true,
    },
    "proposal": {
      type: "string",
      description: "Proposal markdown",
      required: false,
    },
    "proposal-file": {
      type: "string",
      description: "Proposal from markdown file",
      required: false,
    },
    "source": {
      type: "string",
      description: "Source URL (repeatable)",
      required: false,
    },
    "pro": {
      type: "string",
      description: "Pro argument (repeatable)",
      required: false,
    },
    "con": {
      type: "string",
      description: "Con argument (repeatable)",
      required: false,
    },
    "risk": {
      type: "string",
      description: "Risk (repeatable)",
      required: false,
    },
    "recommended": {
      type: "boolean",
      description: "Mark as recommended",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const executionAdrId = args["execution-adr-id"] as string;
      const key = args.key as string;
      const title = args.title as string;

      let proposalMarkdown = args.proposal as string | undefined;
      const proposalFile = args["proposal-file"] as string | undefined;

      if (proposalFile) {
        proposalMarkdown = await readMarkdownFile(proposalFile);
      }

      const sources = toArray(args.source as string | string[] | undefined);
      const pros = toArray(args.pro as string | string[] | undefined);
      const cons = toArray(args.con as string | string[] | undefined);
      const risks = toArray(args.risk as string | string[] | undefined);
      const recommended = args.recommended as boolean | undefined;

      const input = {
        executionAdrId,
        option: {
          key,
          title,
          proposalMarkdown: proposalMarkdown ?? "",
          sources,
          pros,
          cons,
          risks,
          recommended: recommended ?? false,
        },
      };

      const result = AddExecutionAdrOptionInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionAdr } = await getServices();
      const optionResult = await executionAdr.addExecutionAdrOption(result.data);

      mdHeading("Execution ADR Option Added");
      mdKeyValue([
        ["executionAdrId", executionAdrId],
        ["optionId", optionResult.optionId],
        ["key", key],
        ["title", title],
        ["recommended", recommended ? "Yes" : "No"],
        ["pros", pros.length.toString()],
        ["cons", cons.length.toString()],
        ["risks", risks.length.toString()],
        ["sources", sources.length.toString()],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
