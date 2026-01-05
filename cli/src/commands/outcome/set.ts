import { defineCommand } from "citty";
import { SetOutcomesInputSchema, type SetOutcomesInput } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { printError } from "../../errors";
import { mdHeading, mdKeyValue } from "../../output";
import { readJsonFile } from "../../file";
import { initiativeIdArg } from "../../args";

type OutcomeInput = {
  key: string;
  title: string;
  description?: string;
  sortOrder?: number;
  successSignals?: Array<
    | string
    | {
        type?: "metric" | "event" | "log" | "dashboard" | "note";
        name?: string;
        description?: string;
        query?: string;
        link?: string;
      }
  >;
  guardrailSignals?: Array<
    | string
    | {
        type?: "metric" | "event" | "log" | "dashboard" | "note";
        name?: string;
        description?: string;
        query?: string;
        link?: string;
      }
  >;
};

export const setCommand = defineCommand({
  meta: {
    name: "set",
    description: "Replace outcomes for an initiative's brief",
  },
  args: {
    ...initiativeIdArg,
    file: {
      type: "string",
      description: `JSON file with outcomes array. Schema:
[
  {
    "key": "O-1",              // required
    "title": "...",            // required
    "description": "...",      // optional
    "sortOrder": 1,            // optional
    "successSignals": [        // optional
      "Simple string signal",
      { "type": "metric", "name": "Weekly signups", "description": "..." },
      { "type": "dashboard", "link": "https://..." }
    ],
    "guardrailSignals": [      // optional
      "Churn rate < 10%",
      { "type": "metric", "name": "Error rate", "query": "rate < 0.01" }
    ]
  }
]

Signal types: metric, event, log, dashboard, note`,
      required: true,
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const initiativeId =
        (args["initiative-id"] as string | undefined);

      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      if (!args.file) {
        throw new Error("--file is required");
      }

      const outcomes = await readJsonFile<OutcomeInput[]>(args.file as string);

      if (!Array.isArray(outcomes) || outcomes.length === 0) {
        throw new Error("File must contain a non-empty array of outcomes");
      }

      // Validate that required fields are present
      for (const outcome of outcomes) {
        if (!outcome.key) {
          throw new Error(`Outcome missing required 'key' field: ${JSON.stringify(outcome)}`);
        }
        if (!outcome.title) {
          throw new Error(`Outcome missing required 'title' field: ${JSON.stringify(outcome)}`);
        }
      }

      const input = {
        initiativeId,
        outcomes,
      };

      const validationResult = SetOutcomesInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const result = await services.product.setOutcomes(validationResult.data);

      mdHeading("Outcomes Updated");
      mdKeyValue([["Count", String(result.count)]]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
