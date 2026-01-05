import { defineCommand } from "citty";
import { InitBuildSheetInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { sliceIdArg } from "../../args";

export const initCommand = defineCommand({
  meta: {
    name: "init",
    description: "Initialize a build sheet for a slice",
  },
  args: {
    ...sliceIdArg,
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const sliceId = (args["slice-id"] as string | undefined);

      if (!sliceId) {
        throw new Error("--slice-id is required");
      }

      const input = { sliceId };
      const result = InitBuildSheetInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { buildSheet } = await getServices();
      const buildSheetResult = await buildSheet.initBuildSheet(result.data);

      mdHeading("Build Sheet Initialized");
      mdKeyValue([
        ["buildSheetId", buildSheetResult.buildSheetId],
        ["sliceId", sliceId],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
