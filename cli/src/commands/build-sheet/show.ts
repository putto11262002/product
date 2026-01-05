import { defineCommand } from "citty";
import { GetBuildSheetInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { mdHeading, mdKeyValue, mdTable, mdList } from "../../output";
import { printError } from "../../errors";
import { sliceIdArg } from "../../args";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show a build sheet",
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
      const validationResult = GetBuildSheetInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { read } = await getServices();
      const result = await read.getBuildSheet(validationResult.data);

      if (!result) {
        mdHeading("Not Found");
        console.log(`No build sheet found for slice ${sliceId}\n`);
        process.exitCode = 1;
        return;
      }

      mdHeading("Build Sheet");
      mdKeyValue([
        ["id", result.buildSheet.id],
        ["sliceId", result.buildSheet.sliceId],
      ]);

      mdHeading("Decision Bullets", 3);
      const decisionBullets = result.buildSheet.decisionBullets as unknown[];
      const bulletTexts = decisionBullets.map((b) =>
        typeof b === "string" ? b : (b as { text: string }).text
      );
      mdList(bulletTexts);

      mdHeading("Risks", 3);
      const risks = result.buildSheet.risks as unknown[];
      const riskTexts = risks.map((r) =>
        typeof r === "string" ? r : (r as { text: string }).text
      );
      mdList(riskTexts);

      mdHeading("Stories", 3);
      if (result.stories.length === 0) {
        console.log("(none)\n");
      } else {
        for (const story of result.stories) {
          console.log(`### ${story.key ? `[${story.key}] ` : ""}${story.title}\n`);
          if (story.description) {
            console.log(`${story.description}\n`);
          }

          if (story.tasks.length > 0) {
            mdTable(
              ["Category", "Title", "Status"],
              story.tasks.map((t) => [t.category, t.title, t.status])
            );
          } else {
            console.log("_No tasks._\n");
          }
        }
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
