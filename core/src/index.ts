// Services factory (primary API)
export { createServices, destroyServices, type Services } from "./services";

// Service types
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
} from "./services";

// Error class
export { ServiceError, type ServiceErrorCode } from "./services/errors";

// All Zod schemas and inferred types
export * from "./schemas";

// Enum types (for type annotations)
export type {
  InitiativeStatus,
  ProductBriefStatus,
  RequirementKind,
  WorkflowStatus,
  WorkflowFailureType,
  SliceStatus,
  SliceTaskCategory,
  SliceTaskStatus,
  ExecutionPlanStatus,
  ExecutionAdrStatus,
  ExecutionRunStatus,
  DecisionStatus,
  DecisionEventType,
  ReleaseOpsEntryKind,
} from "./schema/enums";

// Enum value arrays (for runtime validation)
export {
  initiativeStatusValues,
  productBriefStatusValues,
  requirementKindValues,
  workflowStatusValues,
  workflowFailureTypeValues,
  sliceStatusValues,
  sliceTaskCategoryValues,
  sliceTaskStatusValues,
  executionPlanStatusValues,
  executionAdrStatusValues,
  executionRunStatusValues,
  decisionStatusValues,
  decisionEventTypeValues,
  releaseOpsEntryKindValues,
} from "./schema/enums";

// Table schemas (for type inference)
export { executionRunEvents, executionAdrOptions } from "./schema/tables";
