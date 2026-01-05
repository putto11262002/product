import { defineCommand } from "citty";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { printError } from "../../errors";
import { mdHeading, mdKeyValue, mdTable, mdList, formatValue } from "../../output";
import {
  GetInitiativeLayer1InputSchema,
  ListInitiativesInputSchema,
  type GetInitiativeLayer1Input,
  type InitiativeLayer1Bundle,
} from "@sabai/product";

export const showCommand = defineCommand({
  meta: {
    name: "show",
    description: "Show Layer 1 bundle for an initiative (brief + outcomes + targeted requirements)",
  },
  args: {
    id: {
      type: "string",
      description: "Initiative ID",
    },
    key: {
      type: "string",
      description: "Initiative key (alternative to --id, requires product context)",
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const services = await getServices();

      let initiativeId: string;

      if (args.id) {
        initiativeId = args.id;
      } else if (args.key) {
        // Need to resolve key to ID by listing initiatives
        const productId = ctx?.context.productId;
        if (!productId) {
          throw new Error("--key requires product context in .product.json");
        }

        const listInput = { productId };
        const listValidationResult = ListInitiativesInputSchema.safeParse(listInput);
        if (!listValidationResult.success) {
          printError(listValidationResult.error);
          return;
        }

        const initiatives = await services.read.listInitiatives(listValidationResult.data);
        const initiative = initiatives.find((i) => i.key === args.key);
        if (!initiative) {
          throw new Error(`Initiative with key '${args.key}' not found`);
        }
        initiativeId = initiative.id;
      } else {
        throw new Error("Either --id or --key is required");
      }

      const input = { initiativeId };
      const validationResult = GetInitiativeLayer1InputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const bundle = await services.read.getInitiativeLayer1(
        validationResult.data,
      ) as InitiativeLayer1Bundle | null;

      if (!bundle) {
        throw new Error(`Initiative with ID '${initiativeId}' not found`);
      }

      mdHeading("Initiative");
      mdKeyValue([
        ["ID", bundle.initiative.id],
        ["Key", bundle.initiative.key],
        ["Name", bundle.initiative.name],
        ["Status", bundle.initiative.status],
      ]);

      mdHeading("Brief");
      if (!bundle.brief) {
        console.log("_No product brief found for this initiative._\n");
      } else {
        mdKeyValue([
          ["ID", bundle.brief.id],
          ["Status", bundle.brief.status],
          ["Problem Statement", bundle.brief.problemStatement ?? "-"],
        ]);

        const targetRoles = Array.isArray(bundle.brief.targetRoles)
          ? bundle.brief.targetRoles.map((item: any) => (typeof item === "string" ? item : item.name))
          : [];
        const scopeIn = Array.isArray(bundle.brief.scopeIn)
          ? bundle.brief.scopeIn.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];
        const scopeOut = Array.isArray(bundle.brief.scopeOut)
          ? bundle.brief.scopeOut.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];
        const constraints = Array.isArray(bundle.brief.constraints)
          ? bundle.brief.constraints.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];
        const assumptions = Array.isArray(bundle.brief.assumptions)
          ? bundle.brief.assumptions.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];
        const dependencies = Array.isArray(bundle.brief.dependencies)
          ? bundle.brief.dependencies.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];
        const risks = Array.isArray(bundle.brief.risks)
          ? bundle.brief.risks.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];
        const blockers = Array.isArray(bundle.brief.blockers)
          ? bundle.brief.blockers.map((item: any) => (typeof item === "string" ? item : item.text))
          : [];

        if (targetRoles.length > 0) {
          console.log("**Target Roles:**");
          mdList(targetRoles);
        }

        if (scopeIn.length > 0) {
          console.log("**In Scope:**");
          mdList(scopeIn);
        }

        if (scopeOut.length > 0) {
          console.log("**Out of Scope:**");
          mdList(scopeOut);
        }

        if (constraints.length > 0) {
          console.log("**Constraints:**");
          mdList(constraints);
        }

        if (assumptions.length > 0) {
          console.log("**Assumptions:**");
          mdList(assumptions);
        }

        if (dependencies.length > 0) {
          console.log("**Dependencies:**");
          mdList(dependencies);
        }

        if (risks.length > 0) {
          console.log("**Risks:**");
          mdList(risks);
        }

        if (blockers.length > 0) {
          console.log("**Blockers:**");
          mdList(blockers);
        }
      }

      mdHeading(`Outcomes (${bundle.outcomes.length})`);
      if (bundle.outcomes.length === 0) {
        console.log("_None._\n");
      } else {
        for (const outcome of bundle.outcomes) {
          console.log(`### ${outcome.key}: ${outcome.title}`);
          if (outcome.description) {
            console.log(`${outcome.description}\n`);
          }

          const successSignals = Array.isArray(outcome.successSignals)
            ? outcome.successSignals
            : [];
          const guardrailSignals = Array.isArray(outcome.guardrailSignals)
            ? outcome.guardrailSignals
            : [];

          if (successSignals.length > 0) {
            console.log("**Success Signals:**");
            for (const signal of successSignals) {
              if (typeof signal === "string") {
                console.log(`  - ${signal}`);
              } else {
                const type = signal.type ?? "note";
                const name = signal.name ?? "";
                const desc = signal.description ?? signal.query ?? signal.link ?? "";
                console.log(`  - [${type}] ${name}${desc ? ": " + desc : ""}`);
              }
            }
            console.log("");
          }

          if (guardrailSignals.length > 0) {
            console.log("**Guardrail Signals:**");
            for (const signal of guardrailSignals) {
              if (typeof signal === "string") {
                console.log(`  - ${signal}`);
              } else {
                const type = signal.type ?? "note";
                const name = signal.name ?? "";
                const desc = signal.description ?? signal.query ?? signal.link ?? "";
                console.log(`  - [${type}] ${name}${desc ? ": " + desc : ""}`);
              }
            }
            console.log("");
          }
        }
      }

      mdHeading(`Targeted Requirements (${bundle.targetedRequirements.length})`);
      if (bundle.targetedRequirements.length === 0) {
        console.log("_None._\n");
      } else {
        for (const req of bundle.targetedRequirements) {
          console.log(`### ${req.key} [${req.kind}]`);
          console.log(`${req.statement}\n`);

          const parts = [];
          if (req.disposition) {
            parts.push(`**Disposition:** ${req.disposition}`);
          }
          if (req.notes) {
            parts.push(`**Notes:** ${req.notes}`);
          }
          if (parts.length > 0) {
            console.log(parts.join(" | "));
            console.log("");
          }
        }
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
