import { defineCommand } from "citty";
import { AppendOpsNoteEntryInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { loadRepoProductContext } from "../../repoContext";
import { readMarkdownFile } from "../../file";
import { initiativeIdArg } from "../../args";

export const appendCommand = defineCommand({
  meta: {
    name: "append",
    description: "Append an entry to ops notes",
  },
  args: {
    ...initiativeIdArg,
    "kind": {
      type: "string",
      description: "Entry kind: flag_ramp|rollback|dashboards_alerts|failure_modes|ownership_escalation|runbook|note",
      required: false,
    },
    "title": {
      type: "string",
      description: "Entry title",
      required: true,
    },
    "body": {
      type: "string",
      description: "Body markdown",
      required: false,
    },
    "body-file": {
      type: "string",
      description: "Body from markdown file",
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
      const ctx = await loadRepoProductContext();
      const initiativeId = args["initiative-id"];
      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      const title = args.title;
      const kindArg = args.kind;
      const bodyArg = args.body;
      const bodyFileArg = args["body-file"];
      const createdBy = args["created-by"];

      // Handle body from file or direct arg
      let bodyMarkdown: string | undefined;
      if (bodyFileArg) {
        bodyMarkdown = await readMarkdownFile(bodyFileArg);
      } else if (bodyArg) {
        bodyMarkdown = bodyArg;
      }

      const input = {
        initiativeId,
        entry: {
          kind: kindArg,
          title,
          bodyMarkdown: bodyMarkdown ?? "",
          data: {},
          createdBy,
        },
      };

      const result = AppendOpsNoteEntryInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { opsNotes } = await getServices();
      const opsResult = await opsNotes.appendOpsNoteEntry(result.data);

      mdHeading("Appended Ops Note Entry");
      mdKeyValue([
        ["entryId", opsResult.entryId],
        ["initiativeId", result.data.initiativeId],
        ["kind", result.data.entry.kind],
        ["title", result.data.entry.title],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
