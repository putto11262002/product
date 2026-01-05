import type {
  CreateProductInput,
  InitInitiativeInput,
  SetOutcomesInput,
  CreateRequirementInput,
  UpsertRequirementInput,
  SetInitiativeRequirementTargetsInput,
} from "../schemas/product";
import type {
  ListProductsInput,
  ListInitiativesInput,
  GetInitiativeLayer1Input,
  ListRequirementsInput,
  GetRequirementInput,
  ListWorkflowsInput,
  GetWorkflowInput,
  ListSlicesInput,
  GetSliceInput,
  GetBuildSheetInput,
  ListExecutionPlansInput,
  GetExecutionPlanInput,
  ListExecutionAdrsInput,
  GetExecutionAdrInput,
  ListExecutionRunsInput,
  GetExecutionRunInput,
  ListAdrsInput,
  GetAdrInput,
  ListOpsNotesInput,
} from "../schemas/read";
import type {
  UpsertWorkflowInput,
  PublishWorkflowCardInput,
  SetWorkflowStatusInput,
} from "../schemas/workflows";
import type {
  UpsertSliceInput,
  SetSliceStatusInput,
  SetSliceInclusionsInput,
} from "../schemas/slices";
import type {
  InitBuildSheetInput,
  SetBuildSheetMetaInput,
  SetBuildSheetStoriesInput,
} from "../schemas/buildSheets";
import type {
  RequestAdrInput,
  AppendResolutionInput,
  ApproveAdrInput,
  SetAdrRefsInput,
} from "../schemas/decisions";
import type {
  DraftExecutionPlanInput,
  ApproveExecutionPlanInput,
  CancelExecutionPlanInput,
  RequestExecutionAdrInput,
  AddExecutionAdrOptionInput,
  ApproveExecutionAdrInput,
  ReconcileExecutionAdrInput,
  StartExecutionRunInput,
  AppendRunEventInput,
  EndExecutionRunInput,
} from "../schemas/execution";
import type {
  InitOpsNotesInput,
  AppendOpsNoteEntryInput,
} from "../schemas/opsNotes";
import type {
  products,
  initiatives,
  productBriefs,
  outcomes,
  requirements,
  initiativeWorkflows,
  workflowCards,
  workflowSteps,
  workflowStepFailures,
  slices,
  sliceBuildSheets,
  sliceStories,
  sliceTasks,
  executionPlans,
  executionAdrs,
  executionAdrOptions,
  executionRuns,
  executionRunEvents,
  decisions,
  decisionResolutions,
  decisionRefs,
  releaseOpsNoteEntries,
} from "../schema/tables";

// Product & Initiative Service
export interface ProductService {
  createProduct(input: CreateProductInput): Promise<{ productId: string }>;
  initInitiative(input: InitInitiativeInput): Promise<{ initiativeId: string; briefId: string }>;
  setOutcomes(input: SetOutcomesInput): Promise<{ count: number }>;
  createRequirement(input: CreateRequirementInput): Promise<{ requirementId: string; key: string }>;
  upsertRequirement(input: UpsertRequirementInput): Promise<{ requirementId: string }>;
  setInitiativeRequirementTargets(input: SetInitiativeRequirementTargetsInput): Promise<{ count: number }>;
}

// Read Service
export interface ReadService {
  listProducts(input?: ListProductsInput): Promise<Array<{ id: string; name: string }>>;
  listInitiatives(input: ListInitiativesInput): Promise<Array<{ id: string; key: string; name: string; status: string }>>;
  listRequirements(input: ListRequirementsInput): Promise<Array<{ id: string; key: string; kind: string; statement: string; deprecatedAt: string | null }>>;
  getRequirement(input: GetRequirementInput): Promise<typeof requirements.$inferSelect | null>;
  getInitiativeLayer1(input: GetInitiativeLayer1Input): Promise<{
    initiative: { id: string; key: string; name: string; status: string; productId: string };
    brief: typeof productBriefs.$inferSelect | null;
    outcomes: Array<typeof outcomes.$inferSelect>;
    targetedRequirements: Array<{
      key: string;
      kind: string;
      notes: string | null;
    }>;
  } | null>;
  listWorkflows(input: ListWorkflowsInput): Promise<Array<{ id: string; key: string; name: string; status: string }>>;
  getWorkflow(input: GetWorkflowInput): Promise<{
    workflow: typeof initiativeWorkflows.$inferSelect;
    activeCard: (typeof workflowCards.$inferSelect & {
      steps: Array<typeof workflowSteps.$inferSelect & {
        failures: Array<typeof workflowStepFailures.$inferSelect>;
        requirementKeys: string[];
      }>;
      requirementKeys: string[];
    }) | null;
  } | null>;
  listSlices(input: ListSlicesInput): Promise<Array<{ id: string; key: string; status: string; maturityTag: string | null }>>;
  getSlice(input: GetSliceInput): Promise<{
    slice: typeof slices.$inferSelect;
    requirementKeys: string[];
    workflowStepIds: string[];
    buildSheetId: string | null;
  } | null>;
  getBuildSheet(input: GetBuildSheetInput): Promise<{
    buildSheet: typeof sliceBuildSheets.$inferSelect;
    stories: Array<typeof sliceStories.$inferSelect & {
      requirementKeys: string[];
      workflowStepIds: string[];
      tasks: Array<typeof sliceTasks.$inferSelect>;
    }>;
  } | null>;
  listExecutionPlans(input: ListExecutionPlansInput): Promise<Array<{ id: string; title: string; status: string; approvedAt: string | null; createdAt: string }>>;
  getExecutionPlan(input: GetExecutionPlanInput): Promise<typeof executionPlans.$inferSelect | null>;
  listExecutionAdrs(input: ListExecutionAdrsInput): Promise<Array<{ id: string; key: string; title: string; status: string; approvedAt: string | null; reconciledAt: string | null }>>;
  getExecutionAdr(input: GetExecutionAdrInput): Promise<{
    adr: typeof executionAdrs.$inferSelect;
    options: Array<typeof executionAdrOptions.$inferSelect>;
  } | null>;
  listExecutionRuns(input: ListExecutionRunsInput): Promise<Array<{
    id: string;
    executionPlanId: string;
    attempt: number;
    status: string;
    prUrl: string | null;
    branchName: string | null;
    startedAt: string;
    endedAt: string | null;
  }>>;
  getExecutionRun(input: GetExecutionRunInput): Promise<{
    run: typeof executionRuns.$inferSelect;
    events: Array<typeof executionRunEvents.$inferSelect>;
  } | null>;
  listAdrs(input: ListAdrsInput): Promise<Array<{ id: string; key: string; title: string; status: string; approvedAt: string | null }>>;
  getAdr(input: GetAdrInput): Promise<{
    decision: typeof decisions.$inferSelect;
    resolutions: Array<typeof decisionResolutions.$inferSelect>;
    refs: Array<typeof decisionRefs.$inferSelect & { targetType: "brief" | "requirement" | "workflow" | "slice" | "build_sheet" }>;
  } | null>;
  listOpsNotes(input: ListOpsNotesInput): Promise<Array<{
    id: string;
    initiativeId: string;
    entries: Array<{
      id: string;
      kind: string;
      title: string;
      createdAt: string;
    }>;
  }>>;
}

// Workflow Service
export interface WorkflowService {
  upsertWorkflow(input: UpsertWorkflowInput): Promise<{ workflowId: string }>;
  setWorkflowStatus(input: SetWorkflowStatusInput): Promise<void>;
  publishWorkflowCard(input: PublishWorkflowCardInput): Promise<{ workflowCardId: string; version: number }>;
}

// Slice Service
export interface SliceService {
  upsertSlice(input: UpsertSliceInput): Promise<{ sliceId: string }>;
  setSliceStatus(input: SetSliceStatusInput): Promise<void>;
  setSliceInclusions(input: SetSliceInclusionsInput): Promise<{ requirements: number; workflowSteps: number }>;
}

// Build Sheet Service
export interface BuildSheetService {
  initBuildSheet(input: InitBuildSheetInput): Promise<{ buildSheetId: string }>;
  setBuildSheetMeta(input: SetBuildSheetMetaInput): Promise<void>;
  setBuildSheetStories(input: SetBuildSheetStoriesInput): Promise<{ stories: number }>;
}

// Decision Service
export interface DecisionService {
  requestAdr(input: RequestAdrInput): Promise<{ decisionId: string }>;
  appendResolution(input: AppendResolutionInput): Promise<{ resolutionId: string }>;
  approveAdr(input: ApproveAdrInput): Promise<void>;
  setAdrRefs(input: SetAdrRefsInput): Promise<{ refs: number }>;
}

// Execution Plan Service
export interface ExecutionPlanService {
  draftExecutionPlan(input: DraftExecutionPlanInput): Promise<{ executionPlanId: string }>;
  approveExecutionPlan(input: ApproveExecutionPlanInput): Promise<void>;
  cancelExecutionPlan(input: CancelExecutionPlanInput): Promise<void>;
}

// Execution ADR Service
export interface ExecutionAdrService {
  requestExecutionAdr(input: RequestExecutionAdrInput): Promise<{ executionAdrId: string }>;
  addExecutionAdrOption(input: AddExecutionAdrOptionInput): Promise<{ optionId: string }>;
  approveExecutionAdr(input: ApproveExecutionAdrInput): Promise<void>;
  reconcileExecutionAdr(input: ReconcileExecutionAdrInput): Promise<void>;
}

// Execution Run Service
export interface ExecutionRunService {
  startExecutionRun(input: StartExecutionRunInput): Promise<{ executionRunId: string; attempt: number }>;
  appendRunEvent(input: AppendRunEventInput): Promise<{ eventId: string }>;
  endExecutionRun(input: EndExecutionRunInput): Promise<void>;
}

// Ops Notes Service
export interface OpsNotesService {
  initOpsNotes(input: InitOpsNotesInput): Promise<{ releaseOpsNotesId: string }>;
  appendOpsNoteEntry(input: AppendOpsNoteEntryInput): Promise<{ entryId: string }>;
}
