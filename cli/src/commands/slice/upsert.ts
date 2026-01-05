import { defineCommand } from "citty";
import { UpsertSliceInputSchema, type UpsertSliceInput } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { printError } from "../../errors";
import { mdHeading, mdKeyValue } from "../../output";
import { toArray } from "../../file";
import { initiativeIdArg } from "../../args";

export const upsertCommand = defineCommand({
  meta: {
    name: "upsert",
    description: "Create or update a slice",
  },
  args: {
    ...initiativeIdArg,
    key: {
      type: "string",
      description: "Slice key (required)",
      required: true,
    },
    status: {
      type: "string",
      description: "Status: planned|active|shipped|deprecated (default: planned)",
    },
    "maturity-tag": {
      type: "string",
      description: "Maturity tag",
    },
    demo: {
      type: "string",
      description: "Demo description",
    },
    exclusion: {
      type: "string",
      description: "Exclusion note (repeatable)",
    },
    dod: {
      type: "string",
      description: "Definition of done item (repeatable)",
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const initiativeId = (args["initiative-id"] as string | undefined);

      if (!initiativeId) {
        throw new Error("--initiative-id is required");
      }

      const input = {
        initiativeId,
        slice: {
          key: args.key,
          status: args.status ?? "planned",
          maturityTag: args["maturity-tag"],
          demo: args.demo,
          includedSummary: {},
          backendScope: {},
          dataScope: {},
          integrations: {},
          observability: {},
          rollout: {},
          rollback: {},
          exclusions: toArray(args.exclusion as string | string[] | undefined),
          dod: toArray(args.dod as string | string[] | undefined),
        },
      };

      const validationResult = UpsertSliceInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const services = await getServices();
      const result = await services.slice.upsertSlice(validationResult.data);

      mdHeading("Slice Upserted");
      mdKeyValue([
        ["Slice ID", result.sliceId],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
