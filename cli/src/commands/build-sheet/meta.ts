import { defineCommand } from "citty";
import { SetBuildSheetMetaInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { toArray } from "../../file";
import { mdHeading } from "../../output";
import { printError } from "../../errors";
import { sliceIdArg } from "../../args";

export const metaCommand = defineCommand({
  meta: {
    name: "meta",
    description: "Set build sheet metadata (decision bullets and risks)",
  },
  args: {
    ...sliceIdArg,
    "decision-bullet": {
      type: "string",
      description: "Decision bullet (repeatable)",
      required: false,
    },
    risk: {
      type: "string",
      description: "Risk note (repeatable)",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const sliceId = (args["slice-id"] as string | undefined);

      if (!sliceId) {
        throw new Error("--slice-id is required");
      }

      const decisionBullets = toArray(args["decision-bullet"] as string | string[] | undefined);
      const risks = toArray(args.risk as string | string[] | undefined);

      const input = {
        sliceId,
        decisionBullets,
        risks,
      };

      const result = SetBuildSheetMetaInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { buildSheet } = await getServices();
      await buildSheet.setBuildSheetMeta(result.data);

      mdHeading("Build Sheet Metadata Updated");
      console.log(`- Decision bullets: ${decisionBullets.length}`);
      console.log(`- Risks: ${risks.length}`);
      console.log("");

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
