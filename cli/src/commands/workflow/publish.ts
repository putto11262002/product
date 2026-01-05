import { defineCommand } from "citty";
import { getServices } from "../../services";
import { toArray, parseKeyValueArg, readJsonFile } from "../../file";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import type { PublishWorkflowCardInput, WorkflowStepInput } from "@sabai/product";

interface StepFromFile {
  stepNumber: number;
  title: string;
  description?: string;
  proofNotes?: string[];
  requirementKeys?: string[];
  failures?: Array<{
    type: string;
    behavior: string;
    sortOrder?: number;
  }>;
}

export const publishCommand = defineCommand({
  meta: {
    name: "publish",
    description: "Publish workflow card with steps",
  },
  args: {
    id: {
      type: "string",
      description: "Workflow ID",
      required: true,
    },
    summary: {
      type: "string",
      description: "Card summary",
    },
    "proof-note": {
      type: "string",
      description: "Proof note (repeatable)",
    },
    "requirement-key": {
      type: "string",
      description: "Workflow-level requirement key (repeatable)",
    },
    step: {
      type: "string",
      description: "Step definition (repeatable, ordered). Format: num=<N>,title=<TITLE>[,description=<DESC>][,requirement=<KEY>]",
    },
    "step-file": {
      type: "string",
      description: `JSON file with steps array (for complex steps). Schema:
[
  {
    "stepNumber": 1,                  // required
    "title": "Step title",            // required
    "description": "...",             // optional
    "proofNotes": ["note1"],          // optional
    "requirementKeys": ["FR-1"],      // optional
    "failures": [                     // optional
      {
        "type": "validation",         // required
        "behavior": "Error message",  // required
        "sortOrder": 1                // optional
      }
    ]
  }
]`,
    },
  },
  async run({ args }) {
    try {
      const { workflow } = await getServices();

      const proofNotes = toArray(args["proof-note"] as string | string[] | undefined);
      const workflowRequirementKeys = toArray(args["requirement-key"] as string | string[] | undefined);

      // Parse steps from either --step args or --step-file
      let steps: Array<{
        stepNumber: number;
        title: string;
        description?: string;
        proofNotes?: string[];
        requirementKeys?: string[];
        failures?: Array<{
          type: string;
          behavior: string;
          sortOrder?: number;
        }>;
      }> = [];

      if (args["step-file"]) {
        const stepsFromFile = await readJsonFile<StepFromFile[]>(args["step-file"] as string);
        steps = stepsFromFile;
      } else {
        const stepArgs = toArray(args.step as string | string[] | undefined);
        if (stepArgs.length === 0) {
          throw new Error("Either --step or --step-file is required");
        }

        steps = stepArgs.map((arg) => {
          const parsed = parseKeyValueArg(arg);
          if (!parsed.num || !parsed.title) {
            throw new Error(`Invalid step format: ${arg}. Must include num=N,title=TITLE`);
          }

          const step: {
            stepNumber: number;
            title: string;
            description?: string;
            requirementKeys?: string[];
          } = {
            stepNumber: parseInt(parsed.num, 10),
            title: parsed.title,
          };

          if (parsed.description) {
            step.description = parsed.description;
          }

          if (parsed.requirement) {
            step.requirementKeys = [parsed.requirement];
          }

          return step;
        });
      }

      // Build card object
      // Note: Zod schema will apply .default([]) for optional arrays during validation
      // TypeScript doesn't reflect this, so we use Record<string, unknown> and let Zod validate
      const cardData: Record<string, unknown> = { steps };

      if (args.summary) {
        cardData.summary = args.summary as string;
      }
      if (proofNotes.length > 0) {
        cardData.proofNotes = proofNotes;
      }
      if (workflowRequirementKeys.length > 0) {
        cardData.workflowRequirementKeys = workflowRequirementKeys;
      }

      const result = await workflow.publishWorkflowCard({
        workflowId: args.id as string,
        card: cardData as PublishWorkflowCardInput["card"],
      });

      mdHeading("Workflow Card Published");
      mdKeyValue([
        ["workflowCardId", result.workflowCardId],
        ["version", String(result.version)],
        ["steps", String(steps.length)],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
