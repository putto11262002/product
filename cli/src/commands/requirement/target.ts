import { defineCommand } from "citty";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { toArray } from "../../file";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { initiativeIdArg } from "../../args";

export const targetCommand = defineCommand({
  meta: {
    name: "target",
    description: "Set initiative requirement targets (include/exclude)",
  },
  args: {
    ...initiativeIdArg,
    include: {
      type: "string",
      description: "Include requirement by key (repeatable)",
      required: false,
    },
    exclude: {
      type: "string",
      description: "Exclude requirement by key - removes from targeting (repeatable)",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const initiativeId = args["initiative-id"] as string | undefined;
      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      // Include requirements are added to the join table
      const targets = toArray(args.include).map((key) => ({ requirementKey: key }));

      if (targets.length === 0 && toArray(args.exclude).length === 0) {
        throw new Error("At least one of --include or --exclude must be provided");
      }

      const { product } = await getServices();

      // Set the targets (this replaces all existing targets)
      const result = await product.setInitiativeRequirementTargets({
        initiativeId,
        targets,
      });

      mdHeading("Set Initiative Requirement Targets");
      mdKeyValue([
        ["included", String(result.count)],
        ["excluded", String(toArray(args.exclude).length)],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
