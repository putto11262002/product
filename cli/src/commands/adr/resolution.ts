import { defineCommand } from "citty";
import { AppendResolutionInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { toArray, readMarkdownFile } from "../../file";

export const resolutionCommand = defineCommand({
  meta: {
    name: "resolution",
    description: "Add a resolution option to an ADR",
  },
  args: {
    "decision-id": {
      type: "string",
      description: "Decision/ADR ID",
      required: true,
    },
    key: {
      type: "string",
      description: "Resolution option key",
      required: true,
    },
    title: {
      type: "string",
      description: "Option title",
      required: true,
    },
    proposal: {
      type: "string",
      description: "Proposal markdown",
      required: false,
    },
    "proposal-file": {
      type: "string",
      description: "Proposal from markdown file",
      required: false,
    },
    pro: {
      type: "string",
      description: "Pro argument (repeatable)",
      required: false,
    },
    con: {
      type: "string",
      description: "Con argument (repeatable)",
      required: false,
    },
    risk: {
      type: "string",
      description: "Risk (repeatable)",
      required: false,
    },
    recommended: {
      type: "boolean",
      description: "Mark as recommended option",
      required: false,
    },
  },
  async run({ args }) {
    try {
      // Handle proposal from file or direct input
      let proposalMarkdown: string | undefined = args.proposal as string | undefined;
      if (args["proposal-file"]) {
        proposalMarkdown = await readMarkdownFile(args["proposal-file"] as string);
      }

      const { decision } = await getServices();

      // Build input object - schema has defaults for arrays and booleans
      const input = {
        decisionId: args["decision-id"],
        key: args.key,
        title: args.title,
        proposalMarkdown: proposalMarkdown || "",
        pros: toArray(args.pro),
        cons: toArray(args.con),
        risks: toArray(args.risk),
        recommended: args.recommended ?? false,
      };

      const validationResult = AppendResolutionInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const result = await decision.appendResolution(validationResult.data);

      mdHeading("Resolution Added");
      mdKeyValue([
        ["resolutionId", result.resolutionId],
        ["key", validationResult.data.key],
        ["title", validationResult.data.title],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
