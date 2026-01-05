import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdTable } from "../../output";
import { printError } from "../../errors";
import { loadRepoProductContext } from "../../repoContext";
import { initiativeIdArg } from "../../args";

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List ops notes for an initiative",
  },
  args: {
    ...initiativeIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const initiativeId = args["initiative-id"] as string | undefined;
      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      const { read } = await getServices();

      const results = await read.listOpsNotes({ initiativeId });

      mdHeading("Ops Notes");

      if (results.length === 0) {
        console.log("(none)\n");
        process.exitCode = 0;
        return;
      }

      for (const opsNote of results) {
        console.log(`### ${opsNote.id}\n`);
        if (opsNote.entries.length === 0) {
          console.log("(no entries)\n");
          continue;
        }

        const rows = opsNote.entries.map((entry) => [
          entry.id,
          entry.kind,
          entry.title,
          entry.createdAt,
        ]);

        mdTable(["Entry ID", "Kind", "Title", "Created At"], rows);
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
