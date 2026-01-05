import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { readMarkdownFile, toArray } from "../../file";
import { RequestExecutionAdrInputSchema } from "@sabai/product";

export const requestCommand = defineCommand({
  meta: {
    name: "request",
    description: "Request an execution ADR",
  },
  args: {
    "build-sheet-id": {
      type: "string",
      description: "Build sheet ID (required)",
      required: true,
    },
    "key": {
      type: "string",
      description: "ADR key (required)",
      required: true,
    },
    "title": {
      type: "string",
      description: "ADR title (required)",
      required: true,
    },
    "question": {
      type: "string",
      description: "Decision question (required)",
      required: true,
    },
    "context": {
      type: "string",
      description: "Context markdown",
      required: false,
    },
    "context-file": {
      type: "string",
      description: "Context from markdown file",
      required: false,
    },
    "tag": {
      type: "string",
      description: "Tag (repeatable)",
      required: false,
    },
    "created-by": {
      type: "string",
      description: "Creator name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const buildSheetId = args["build-sheet-id"] as string;
      const key = args.key as string;
      const title = args.title as string;
      const question = args.question as string;

      let contextMarkdown = args.context as string | undefined;
      const contextFile = args["context-file"] as string | undefined;

      if (contextFile) {
        contextMarkdown = await readMarkdownFile(contextFile);
      }

      const tags = toArray(args.tag as string | string[] | undefined);
      const createdBy = args["created-by"] as string | undefined;

      const input = {
        buildSheetId,
        key,
        title,
        question,
        contextMarkdown,
        tags,
        createdBy,
      };

      const result = RequestExecutionAdrInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionAdr } = await getServices();
      const adrResult = await executionAdr.requestExecutionAdr(result.data);

      mdHeading("Execution ADR Requested");
      mdKeyValue([
        ["executionAdrId", adrResult.executionAdrId],
        ["buildSheetId", buildSheetId],
        ["key", key],
        ["title", title],
        ["question", question],
        ["tags", tags.join(", ") || "-"],
        ["createdBy", createdBy ?? "-"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
