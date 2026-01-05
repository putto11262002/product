import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue, mdCodeBlock, mdTable } from "../../output";
import { printError } from "../../errors";
import { GetExecutionAdrInputSchema, executionAdrOptions } from "@sabai/product";

type ExecutionAdrOption = typeof executionAdrOptions.$inferSelect;

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show an execution ADR",
  },
  args: {
    "id": {
      type: "string",
      description: "Execution ADR ID (required)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const input = {
        executionAdrId: args.id as string,
      };

      const result = GetExecutionAdrInputSchema.safeParse(input);
      if (!result.success) {
        printError(result.error);
        return;
      }

      const { read } = await getServices();
      const adrData = await read.getExecutionAdr(result.data);

      if (!adrData) {
        mdHeading("Not Found");
        console.log(`No execution ADR found with ID ${result.data.executionAdrId}\n`);
        process.exitCode = 1;
        return;
      }

      const { adr, options } = adrData;

      mdHeading("Execution ADR");
      mdKeyValue([
        ["id", adr.id],
        ["buildSheetId", adr.buildSheetId ?? "-"],
        ["key", adr.key],
        ["title", adr.title],
        ["question", adr.question],
        ["status", adr.status],
        ["tags", (adr.tags as string[])?.join(", ") ?? "-"],
        ["approvedOptionId", adr.approvedOptionId ?? "-"],
        ["createdBy", adr.createdBy ?? "-"],
        ["approvedBy", adr.approvedBy ?? "-"],
        ["reconciledBy", adr.reconciledBy ?? "-"],
        ["reconciledRef", adr.reconciledRef ?? "-"],
        ["createdAt", adr.createdAt ? new Date(adr.createdAt).toISOString() : "-"],
        ["approvedAt", adr.approvedAt ? new Date(adr.approvedAt).toISOString() : "-"],
        ["reconciledAt", adr.reconciledAt ? new Date(adr.reconciledAt).toISOString() : "-"],
      ]);

      if (adr.contextMarkdown) {
        mdHeading("Context", 3);
        mdCodeBlock(adr.contextMarkdown, "markdown");
      }

      if (adr.decisionMarkdown) {
        mdHeading("Decision", 3);
        mdCodeBlock(adr.decisionMarkdown, "markdown");
      }

      mdHeading("Options", 3);
      if (options && options.length > 0) {
        mdTable(
          ["Key", "Title", "Recommended", "Pros", "Cons", "Risks"],
          options.map((opt: ExecutionAdrOption) => [
            opt.key,
            opt.title,
            opt.recommended ? "Yes" : "No",
            opt.pros?.length?.toString() ?? "0",
            opt.cons?.length?.toString() ?? "0",
            opt.risks?.length?.toString() ?? "0",
          ])
        );

        for (const opt of options) {
          console.log(`\n#### Option: ${opt.key} - ${opt.title}\n`);

          if (opt.proposalMarkdown) {
            mdCodeBlock(opt.proposalMarkdown, "markdown");
          }

          if (opt.pros && opt.pros.length > 0) {
            console.log("**Pros:**\n");
            for (const pro of opt.pros) {
              console.log(`- ${pro}`);
            }
            console.log("");
          }

          if (opt.cons && opt.cons.length > 0) {
            console.log("**Cons:**\n");
            for (const con of opt.cons) {
              console.log(`- ${con}`);
            }
            console.log("");
          }

          if (opt.risks && opt.risks.length > 0) {
            console.log("**Risks:**\n");
            for (const risk of opt.risks) {
              console.log(`- ${risk}`);
            }
            console.log("");
          }

          if (opt.sources && opt.sources.length > 0) {
            console.log("**Sources:**\n");
            for (const source of opt.sources) {
              console.log(`- ${source}`);
            }
            console.log("");
          }
        }
      } else {
        console.log("(none)\n");
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
