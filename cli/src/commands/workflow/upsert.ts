import { defineCommand } from "citty";
import { UpsertWorkflowInputSchema, type UpsertWorkflowInput } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { toArray } from "../../file";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { initiativeIdArg } from "../../args";

export const upsertCommand = defineCommand({
  meta: {
    name: "upsert",
    description: "Upsert a workflow",
  },
  args: {
    ...initiativeIdArg,
    key: {
      type: "string",
      description: "Workflow key",
      required: true,
    },
    name: {
      type: "string",
      description: "Workflow name",
      required: true,
    },
    "primary-role": {
      type: "string",
      description: "Primary user role",
    },
    goal: {
      type: "string",
      description: "Workflow goal description",
    },
    tier: {
      type: "string",
      description: "Tier level",
    },
    "maturity-target": {
      type: "string",
      description: "Maturity target",
    },
    owner: {
      type: "string",
      description: "Owner",
    },
    status: {
      type: "string",
      description: "Status: stub|active|shipped|deprecated (default: stub)",
    },
    note: {
      type: "string",
      description: "Note (repeatable)",
    },
    "linked-fr-nfr": {
      type: "string",
      description: "Link to FR/NFR key (repeatable)",
    },
  },
  async run({ args }) {
    try {
      const { workflow } = await getServices();

      // Resolve initiative ID from args
      const initiativeId: string | undefined = args["initiative-id"];

      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      const notes = toArray(args.note);
      const linkedFrNfr = toArray(args["linked-fr-nfr"]);

      // Build workflow object
      const workflowData: Record<string, unknown> = {
        key: args.key,
        name: args.name,
      };

      if (args["primary-role"]) workflowData.primaryRole = args["primary-role"];
      if (args.goal) workflowData.goal = args.goal;
      if (args.tier) workflowData.tier = args.tier;
      if (args["maturity-target"]) workflowData.maturityTarget = args["maturity-target"];
      if (args.owner) workflowData.owner = args.owner;
      if (args.status) workflowData.status = args.status;
      if (notes.length > 0) workflowData.notes = notes;
      if (linkedFrNfr.length > 0) workflowData.linkedFrNfr = linkedFrNfr;

      // Validate input
      const input = {
        initiativeId,
        workflow: workflowData,
      };

      const validationResult = UpsertWorkflowInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const result = await workflow.upsertWorkflow(validationResult.data);

      mdHeading("Workflow Upserted");
      mdKeyValue([
        ["workflowId", result.workflowId],
        ["key", validationResult.data.workflow.key],
        ["name", validationResult.data.workflow.name],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
