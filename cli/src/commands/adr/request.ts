import { defineCommand } from "citty";
import { RequestAdrInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { toArray, readMarkdownFile } from "../../file";
import { productIdArg, initiativeIdArg, sliceIdArg } from "../../args";

export const requestCommand = defineCommand({
  meta: {
    name: "request",
    description: "Create or update an ADR request",
  },
  args: {
    ...productIdArg,
    key: {
      type: "string",
      description: "ADR key",
      required: true,
    },
    title: {
      type: "string",
      description: "ADR title",
      required: true,
    },
    question: {
      type: "string",
      description: "Decision question",
      required: true,
    },
    context: {
      type: "string",
      description: "Context markdown",
      required: false,
    },
    "context-file": {
      type: "string",
      description: "Context from markdown file",
      required: false,
    },
    status: {
      type: "string",
      description:
        "Status: draft|researching|resolutions_ready|accepted|rejected|proposed|superseded|deprecated (default: draft)",
      required: false,
    },
    tag: {
      type: "string",
      description: "Tag (repeatable)",
      required: false,
    },
    ...initiativeIdArg,
    ...sliceIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const productId = (args["product-id"] as string | undefined) ?? ctx?.context.productId;

      if (!productId) {
        throw new Error("--product-id is required (or set in .product.json)");
      }

      // Handle context from file or direct input
      let contextMarkdown: string | undefined = args.context as string | undefined;
      if (args["context-file"]) {
        contextMarkdown = await readMarkdownFile(args["context-file"] as string);
      }

      const { decision } = await getServices();

      // Build input object - schema has defaults for status and tags
      const input = {
        productId,
        key: args.key,
        title: args.title,
        question: args.question,
        status: args.status || "draft",
        tags: toArray(args.tag),
        ...(contextMarkdown && { contextMarkdown }),
        ...(args["initiative-id"] && { initiativeId: args["initiative-id"] }),
        ...(args["slice-id"] && { sliceId: args["slice-id"] }),
      };

      const validationResult = RequestAdrInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const result = await decision.requestAdr(validationResult.data);

      mdHeading("ADR Requested");
      mdKeyValue([
        ["decisionId", result.decisionId],
        ["key", validationResult.data.key],
        ["title", validationResult.data.title],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
