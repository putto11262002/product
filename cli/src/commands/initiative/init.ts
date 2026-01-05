import { defineCommand } from "citty";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { printError } from "../../errors";
import { mdHeading, mdKeyValue } from "../../output";
import { toArray } from "../../file";
import { InitInitiativeInputSchema, type InitInitiativeInput } from "@sabai/product";
import { productIdArg } from "../../args";

export const initCommand = defineCommand({
  meta: {
    name: "init",
    description: "Create an initiative + its brief atomically",
  },
  args: {
    ...productIdArg,
    key: {
      type: "string",
      description: "Initiative key (required)",
      required: true,
    },
    name: {
      type: "string",
      description: "Initiative name (required)",
      required: true,
    },
    status: {
      type: "string",
      description: "Status: planned|active|shipped|archived (default: planned)",
    },
    "brief-status": {
      type: "string",
      description: "Brief status: draft|active|locked|deprecated (default: draft)",
    },
    "brief-problem": {
      type: "string",
      description: "Problem statement",
    },
    "brief-target-role": {
      type: "string",
      description: "Target role (repeatable)",
    },
    "brief-scope-in": {
      type: "string",
      description: "In-scope item (repeatable)",
    },
    "brief-scope-out": {
      type: "string",
      description: "Out-of-scope item (repeatable)",
    },
    "brief-constraint": {
      type: "string",
      description: "Constraint (repeatable)",
    },
    "brief-assumption": {
      type: "string",
      description: "Assumption (repeatable)",
    },
    "brief-dependency": {
      type: "string",
      description: "Dependency (repeatable)",
    },
    "brief-risk": {
      type: "string",
      description: "Risk (repeatable)",
    },
    "brief-blocker": {
      type: "string",
      description: "Blocker (repeatable)",
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const productId = (args["product-id"] as string | undefined) ?? ctx?.context.productId;

      if (!productId) {
        throw new Error("--product-id is required (or set in .product.json)");
      }

      const input = {
        productId,
        initiative: {
          key: args.key,
          name: args.name,
          ...(args.status && { status: args.status }),
        },
        brief: {
          ...(args["brief-status"] && { status: args["brief-status"] }),
          ...(args["brief-problem"] && { problemStatement: args["brief-problem"] }),
          ...(args["brief-target-role"] && {
            targetRoles: toArray(args["brief-target-role"]),
          }),
          ...(args["brief-scope-in"] && {
            scopeIn: toArray(args["brief-scope-in"]),
          }),
          ...(args["brief-scope-out"] && {
            scopeOut: toArray(args["brief-scope-out"]),
          }),
          ...(args["brief-constraint"] && {
            constraints: toArray(args["brief-constraint"]),
          }),
          ...(args["brief-assumption"] && {
            assumptions: toArray(args["brief-assumption"]),
          }),
          ...(args["brief-dependency"] && {
            dependencies: toArray(args["brief-dependency"]),
          }),
          ...(args["brief-risk"] && {
            risks: toArray(args["brief-risk"]),
          }),
          ...(args["brief-blocker"] && {
            blockers: toArray(args["brief-blocker"]),
          }),
        },
      };

      const validationResult = InitInitiativeInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const result = await services.product.initInitiative(validationResult.data);

      mdHeading("Initiative Initialized");
      mdKeyValue([
        ["Initiative ID", result.initiativeId],
        ["Brief ID", result.briefId],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
