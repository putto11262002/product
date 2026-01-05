import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { readMarkdownFile } from "../../file";
import { AppendRunEventInputSchema } from "@sabai/product";

export const eventCommand = defineCommand({
  meta: {
    name: "event",
    description: "Append an event to an execution run",
  },
  args: {
    "execution-run-id": {
      type: "string",
      description: "Execution run ID (required)",
      required: true,
    },
    "type": {
      type: "string",
      description: "Event type (default: note)",
      required: false,
    },
    "body": {
      type: "string",
      description: "Event body markdown",
      required: false,
    },
    "body-file": {
      type: "string",
      description: "Event body from markdown file",
      required: false,
    },
    "actor": {
      type: "string",
      description: "Actor name",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const executionRunId = args["execution-run-id"] as string;
      const type = (args.type as string | undefined) ?? "note";

      let bodyMarkdown = args.body as string | undefined;
      const bodyFile = args["body-file"] as string | undefined;

      if (bodyFile) {
        bodyMarkdown = await readMarkdownFile(bodyFile);
      }

      const actor = args.actor as string | undefined;

      const input = {
        executionRunId,
        type,
        bodyMarkdown: bodyMarkdown ?? "",
        actor,
      };

      const result = AppendRunEventInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { executionRun } = await getServices();
      const eventResult = await executionRun.appendRunEvent(result.data);

      mdHeading("Execution Run Event Added");
      mdKeyValue([
        ["executionRunId", executionRunId],
        ["eventId", eventResult.eventId],
        ["type", type],
        ["actor", actor ?? "-"],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
