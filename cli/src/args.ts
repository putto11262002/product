// src/args.ts
// Shared argument definitions for the product CLI

export const productIdArg = {
  "product-id": {
    type: "string" as const,
    description: "Product ID (or use repo default)",
    required: false,
  },
};

export const initiativeIdArg = {
  "initiative-id": {
    type: "string" as const,
    description: "Initiative ID (or use repo default)",
    required: false,
  },
};

export const sliceIdArg = {
  "slice-id": {
    type: "string" as const,
    description: "Slice ID (or use repo default)",
    required: false,
  },
};

export const workflowIdArg = {
  "workflow-id": {
    type: "string" as const,
    description: "Workflow ID",
    required: false,
  },
};

export const adrIdArg = {
  "adr-id": {
    type: "string" as const,
    description: "ADR ID",
    required: false,
  },
};

export const executionPlanIdArg = {
  "plan-id": {
    type: "string" as const,
    description: "Execution plan ID",
    required: false,
  },
};

export const executionRunIdArg = {
  "run-id": {
    type: "string" as const,
    description: "Execution run ID",
    required: false,
  },
};
