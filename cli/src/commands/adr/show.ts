import { defineCommand } from "citty";
import { GetAdrInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue, mdCodeBlock, mdTable, formatValue } from "../../output";
import { printError } from "../../errors";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show ADR details",
  },
  args: {
    id: {
      type: "string",
      description: "ADR ID",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        decisionId: args.id,
      };

      const validationResult = GetAdrInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { read } = await getServices();
      const result = await read.getAdr(validationResult.data);

      if (!result) {
        throw new Error(`ADR not found: ${validationResult.data.decisionId}`);
      }

      const { decision, resolutions } = result;

      mdHeading("ADR Details");
      mdKeyValue([
        ["ID", decision.id],
        ["Key", decision.key],
        ["Title", decision.title],
        ["Status", decision.status],
        ["Question", decision.question],
        ["Tags", formatValue(decision.tags)],
        ["Approved Resolution", decision.approvedResolutionId ?? "-"],
        ["Approved By", decision.approvedBy ?? "-"],
        ["Approved At", decision.approvedAt ?? "-"],
      ]);

      if (decision.contextMarkdown) {
        mdHeading("Context", 3);
        mdCodeBlock(decision.contextMarkdown, "markdown");
      }

      if (resolutions && resolutions.length > 0) {
        mdHeading("Resolutions", 3);
        mdTable(
          ["ID", "Key", "Title", "Recommended"],
          resolutions.map((resolution) => [
            resolution.id,
            resolution.key,
            resolution.title,
            formatValue(resolution.recommended),
          ]),
        );
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
