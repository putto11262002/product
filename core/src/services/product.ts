import { and, eq, inArray, like } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  initiativeRequirements,
  initiatives,
  outcomes,
  productBriefs,
  products,
  requirements,
} from "../schema/tables";
import { ServiceError } from "./errors";
import type { ProductService } from "./types";
import type { NoteItem } from "../schemas/product";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single
    .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens
}

export function createProductService(db: AppDatabase): ProductService {
  return {
    async createProduct(input) {
      const slug = generateSlug(input.name);
      const [row] = await db
        .insert(products)
        .values({ slug, name: input.name })
        .returning({ productId: products.id });
      return { productId: row!.productId };
    },

    async initInitiative(input) {

      return db.transaction(async (tx) => {
        const [initiativeRow] = await tx
          .insert(initiatives)
          .values({
            productId: input.productId,
            key: input.initiative.key,
            name: input.initiative.name,
            status: input.initiative.status,
          })
          .returning({ id: initiatives.id });

        if (!initiativeRow) {
          throw new ServiceError("INVARIANT_VIOLATION", "Failed to create initiative");
        }

        const [briefRow] = await tx
          .insert(productBriefs)
          .values({
            initiativeId: initiativeRow.id,
            status: input.brief.status,
            problemStatement: input.brief.problemStatement,
            targetRoles: input.brief.targetRoles,
            scopeIn: input.brief.scopeIn,
            scopeOut: input.brief.scopeOut,
            constraints: input.brief.constraints as NoteItem[],
            assumptions: input.brief.assumptions as NoteItem[],
            dependencies: input.brief.dependencies as NoteItem[],
            risks: input.brief.risks as NoteItem[],
            blockers: input.brief.blockers as NoteItem[],
          })
          .returning({ id: productBriefs.id });

        if (!briefRow) {
          throw new ServiceError("INVARIANT_VIOLATION", "Failed to create product brief");
        }

        return { initiativeId: initiativeRow.id, briefId: briefRow.id };
      });
    },

    async setOutcomes(input) {

      return db.transaction(async (tx) => {
        const [brief] = await tx
          .select({ id: productBriefs.id })
          .from(productBriefs)
          .where(eq(productBriefs.initiativeId, input.initiativeId))
          .limit(1);

        if (!brief) {
          throw new ServiceError("NOT_FOUND", "Product brief not found for initiative", {
            initiativeId: input.initiativeId,
          });
        }

        await tx.delete(outcomes).where(eq(outcomes.productBriefId, brief.id));

        if (input.outcomes.length === 0) return { count: 0 };

        await tx.insert(outcomes).values(
          input.outcomes.map((o) => ({
            productBriefId: brief.id,
            key: o.key,
            title: o.title,
            description: o.description,
            sortOrder: o.sortOrder,
            successSignals: o.successSignals,
            guardrailSignals: o.guardrailSignals,
          })),
        );

        return { count: input.outcomes.length };
      });
    },

    async createRequirement(input) {
      // Find the highest existing key number for this product+kind
      const existing = await db
        .select({ key: requirements.key })
        .from(requirements)
        .where(
          and(
            eq(requirements.productId, input.productId),
            like(requirements.key, `${input.kind}-%`)
          )
        );

      // Parse numbers and find max
      const numbers = existing
        .map(r => parseInt(r.key.replace(`${input.kind}-`, ''), 10))
        .filter(n => !isNaN(n));
      const nextNum = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
      const key = `${input.kind}-${nextNum}`;

      const deprecatedAt = input.deprecatedAt
        ? new Date(input.deprecatedAt).toISOString()
        : null;

      // Insert with generated key
      const [row] = await db
        .insert(requirements)
        .values({
          productId: input.productId,
          key,
          kind: input.kind,
          statement: input.statement,
          proofHook: input.proofHook ?? {},
          failureModes: input.failureModes ?? [],
          deprecatedAt,
        })
        .returning({ requirementId: requirements.id, key: requirements.key });

      return { requirementId: row!.requirementId, key: row!.key };
    },

    async upsertRequirement(input) {
      const deprecatedAt = input.requirement.deprecatedAt
        ? new Date(input.requirement.deprecatedAt).toISOString()
        : null;

      const [row] = await db
        .insert(requirements)
        .values({
          productId: input.productId,
          key: input.requirement.key,
          kind: input.requirement.kind,
          statement: input.requirement.statement,
          proofHook: input.requirement.proofHook,
          failureModes: input.requirement.failureModes,
          deprecatedAt,
        })
        .onConflictDoUpdate({
          target: [requirements.productId, requirements.key],
          set: {
            kind: input.requirement.kind,
            statement: input.requirement.statement,
            proofHook: input.requirement.proofHook,
            failureModes: input.requirement.failureModes,
            deprecatedAt,
            updatedAt: new Date().toISOString(),
          },
        })
        .returning({ requirementId: requirements.id });
      return { requirementId: row!.requirementId };
    },

    async setInitiativeRequirementTargets(input) {

      return db.transaction(async (tx) => {
        const [initiative] = await tx
          .select({ id: initiatives.id, productId: initiatives.productId })
          .from(initiatives)
          .where(eq(initiatives.id, input.initiativeId))
          .limit(1);

        if (!initiative) {
          throw new ServiceError("NOT_FOUND", "Initiative not found", {
            initiativeId: input.initiativeId,
          });
        }

        const targetsById = input.targets.filter((t) => t.requirementId);
        const targetsByKey = input.targets.filter((t) => t.requirementKey);

        const requirementIdsFromKeys = new Map<string, string>();

        if (targetsByKey.length > 0) {
          const keys = targetsByKey.map((t) => t.requirementKey!);
          const rows = await tx
            .select({ id: requirements.id, key: requirements.key })
            .from(requirements)
            .where(and(eq(requirements.productId, initiative.productId), inArray(requirements.key, keys)));

          for (const row of rows) requirementIdsFromKeys.set(row.key, row.id);

          const missing = keys.filter((k) => !requirementIdsFromKeys.has(k));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown requirement key(s)", {
              missingKeys: missing,
            });
          }
        }

        if (targetsById.length > 0) {
          const ids = targetsById.map((t) => t.requirementId!);
          const rows = await tx
            .select({ id: requirements.id, productId: requirements.productId })
            .from(requirements)
            .where(inArray(requirements.id, ids));

          const found = new Map(rows.map((r) => [r.id, r.productId]));
          const missing = ids.filter((id) => !found.has(id));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown requirement id(s)", {
              missingIds: missing,
            });
          }

          const wrongProduct = ids.filter((id) => found.get(id) !== initiative.productId);
          if (wrongProduct.length > 0) {
            throw new ServiceError(
              "INVARIANT_VIOLATION",
              "Requirement(s) do not belong to initiative product",
              { requirementIds: wrongProduct },
            );
          }
        }

        await tx
          .delete(initiativeRequirements)
          .where(eq(initiativeRequirements.initiativeId, initiative.id));

        if (input.targets.length === 0) return { count: 0 };

        const rowsToInsert = input.targets.map((t) => ({
          initiativeId: initiative.id,
          requirementId: t.requirementId ?? requirementIdsFromKeys.get(t.requirementKey!)!,
          notes: t.notes,
        }));

        await tx.insert(initiativeRequirements).values(rowsToInsert);
        return { count: rowsToInsert.length };
      });
    },
  };
}
