import { getDatabase, closeDatabase } from "../db";
import { createProductService } from "./product";
import { createReadService } from "./read";
import { createWorkflowService } from "./workflows";
import { createSliceService } from "./slices";
import { createBuildSheetService } from "./buildSheets";
import { createDecisionService } from "./decisions";
import { createExecutionPlanService } from "./executionPlans";
import { createExecutionAdrService } from "./executionAdrs";
import { createExecutionRunService } from "./executionRuns";
import { createOpsNotesService } from "./opsNotes";
import type {
  ProductService,
  ReadService,
  WorkflowService,
  SliceService,
  BuildSheetService,
  DecisionService,
  ExecutionPlanService,
  ExecutionAdrService,
  ExecutionRunService,
  OpsNotesService,
} from "./types";

export interface Services {
  product: ProductService;
  read: ReadService;
  workflow: WorkflowService;
  slice: SliceService;
  buildSheet: BuildSheetService;
  decision: DecisionService;
  executionPlan: ExecutionPlanService;
  executionAdr: ExecutionAdrService;
  executionRun: ExecutionRunService;
  opsNotes: OpsNotesService;
}

let servicesInstance: Services | null = null;
let currentDbPath: string | null = null;

/**
 * Creates or returns cached services instance.
 * @param databasePath - Path to SQLite database file (default: "./data/product.db")
 */
export function createServices(databasePath?: string): Services {
  const path = databasePath || "./data/product.db";

  // Return cached instance if same path
  if (servicesInstance && currentDbPath === path) {
    return servicesInstance;
  }

  const db = getDatabase(path);
  currentDbPath = path;

  servicesInstance = {
    product: createProductService(db),
    read: createReadService(db),
    workflow: createWorkflowService(db),
    slice: createSliceService(db),
    buildSheet: createBuildSheetService(db),
    decision: createDecisionService(db),
    executionPlan: createExecutionPlanService(db),
    executionAdr: createExecutionAdrService(db),
    executionRun: createExecutionRunService(db),
    opsNotes: createOpsNotesService(db),
  };

  return servicesInstance;
}

/**
 * Destroys the services instance and closes the database connection.
 */
export function destroyServices(): void {
  closeDatabase();
  servicesInstance = null;
  currentDbPath = null;
}

// Re-export types
export type {
  ProductService,
  ReadService,
  WorkflowService,
  SliceService,
  BuildSheetService,
  DecisionService,
  ExecutionPlanService,
  ExecutionAdrService,
  ExecutionRunService,
  OpsNotesService,
} from "./types";

// Re-export errors
export { ServiceError, type ServiceErrorCode } from "./errors";
