import { defineCommand } from "citty";
import { InitOpsNotesInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { loadRepoProductContext } from "../../repoContext";
import { initiativeIdArg } from "../../args";

export const initCommand = defineCommand({
  meta: {
    name: "init",
    description: "Initialize ops notes for an initiative",
  },
  args: {
    ...initiativeIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const initiativeId = args["initiative-id"];
      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      const input = {
        initiativeId,
      };

      const result = InitOpsNotesInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { opsNotes } = await getServices();
      const opsResult = await opsNotes.initOpsNotes(result.data);

      mdHeading("Initialized Ops Notes");
      mdKeyValue([
        ["releaseOpsNotesId", opsResult.releaseOpsNotesId],
        ["initiativeId", result.data.initiativeId],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
