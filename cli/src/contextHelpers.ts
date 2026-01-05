import { loadRepoProductContext } from "./repoContext";

/**
 * Get productId from args or .product.json, throw if missing
 */
export async function getProductId(args: Record<string, unknown>): Promise<string> {
  const ctx = await loadRepoProductContext();
  const productId = (args["product-id"] as string | undefined) ?? ctx?.context.productId;
  if (!productId) {
    throw new Error("--product-id is required (or set in .product.json)");
  }
  return productId;
}

/**
 * Get initiativeId from args, throw if missing
 */
export async function getInitiativeId(args: Record<string, unknown>): Promise<string> {
  const initiativeId = args["initiative-id"] as string | undefined;
  if (!initiativeId) {
    throw new Error("--initiative-id is required");
  }
  return initiativeId;
}

/**
 * Get sliceId from args, throw if missing
 */
export async function getSliceId(args: Record<string, unknown>): Promise<string> {
  const sliceId = args["slice-id"] as string | undefined;
  if (!sliceId) {
    throw new Error("--slice-id is required");
  }
  return sliceId;
}

/**
 * Get workflowId from args, throw if missing
 */
export async function getWorkflowId(args: Record<string, unknown>): Promise<string> {
  const workflowId = args["workflow-id"] as string | undefined;
  if (!workflowId) {
    throw new Error("--workflow-id is required");
  }
  return workflowId;
}

/**
 * Get adrId from args, throw if missing
 */
export async function getAdrId(args: Record<string, unknown>): Promise<string> {
  const adrId = args["adr-id"] as string | undefined;
  if (!adrId) {
    throw new Error("--adr-id is required");
  }
  return adrId;
}

/**
 * Get executionPlanId from args, throw if missing
 */
export async function getExecutionPlanId(args: Record<string, unknown>): Promise<string> {
  const planId = args["plan-id"] as string | undefined;
  if (!planId) {
    throw new Error("--plan-id is required");
  }
  return planId;
}

/**
 * Get executionRunId from args, throw if missing
 */
export async function getExecutionRunId(args: Record<string, unknown>): Promise<string> {
  const runId = args["run-id"] as string | undefined;
  if (!runId) {
    throw new Error("--run-id is required");
  }
  return runId;
}

// Optional variants that return undefined instead of throwing

/**
 * Get optional productId from args or .product.json, return undefined if missing
 */
export async function getOptionalProductId(args: Record<string, unknown>): Promise<string | undefined> {
  const ctx = await loadRepoProductContext();
  return (args["product-id"] as string | undefined) ?? ctx?.context.productId;
}

/**
 * Get optional initiativeId from args, return undefined if missing
 */
export async function getOptionalInitiativeId(args: Record<string, unknown>): Promise<string | undefined> {
  return args["initiative-id"] as string | undefined;
}

/**
 * Get optional sliceId from args, return undefined if missing
 */
export async function getOptionalSliceId(args: Record<string, unknown>): Promise<string | undefined> {
  return args["slice-id"] as string | undefined;
}

/**
 * Get optional workflowId from args, return undefined if missing
 */
export async function getOptionalWorkflowId(args: Record<string, unknown>): Promise<string | undefined> {
  return args["workflow-id"] as string | undefined;
}

/**
 * Get optional adrId from args, return undefined if missing
 */
export async function getOptionalAdrId(args: Record<string, unknown>): Promise<string | undefined> {
  return args["adr-id"] as string | undefined;
}

/**
 * Get optional executionPlanId from args, return undefined if missing
 */
export async function getOptionalExecutionPlanId(args: Record<string, unknown>): Promise<string | undefined> {
  return args["plan-id"] as string | undefined;
}

/**
 * Get optional executionRunId from args, return undefined if missing
 */
export async function getOptionalExecutionRunId(args: Record<string, unknown>): Promise<string | undefined> {
  return args["run-id"] as string | undefined;
}
