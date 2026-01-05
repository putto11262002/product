import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  FileText,
  Flag,
  FolderOpen,
  GitBranch,
  Layers,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ScrollText,
} from "lucide-react";
import { Badge } from "@sabai/ui/components/ui/badge";
import { Button } from "@sabai/ui/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@sabai/ui/components/ui/card";
import { Input } from "@sabai/ui/components/ui/input";
import { Separator } from "@sabai/ui/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@sabai/ui/components/ui/table";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@sabai/ui/components/ui/sidebar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@sabai/ui/components/ui/empty";
import { Toaster } from "@sabai/ui/components/ui/sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@sabai/ui/components/ui/dropdown-menu";
import { Item, ItemContent, ItemTitle, ItemDescription } from "@sabai/ui/components/ui/item";

import type { ProductSummary } from "@/components/project-switcher";
import {
  InitiativeSwitcher,
  type InitiativeSummary as InitiativeSummaryLite,
} from "@/components/initiative-switcher";
import { RequirementSheet, type RequirementData } from "@/components/requirement-sheet";
import { ProductSelection } from "@/pages/ProductSelection";
import { client } from "@/lib/api";

type InitiativeSummary = InitiativeSummaryLite & {
  createdAt: string;
  updatedAt: string;
};

type ProductBrief = {
  id: string;
  initiativeId: string;
  status: string;
  problemStatement: string | null;
  targetRoles: unknown;
  scopeIn: unknown;
  scopeOut: unknown;
  constraints: unknown;
  assumptions: unknown;
  dependencies: unknown;
  risks: unknown;
  blockers: unknown;
  createdAt: string;
  updatedAt: string;
};

type Outcome = {
  id: string;
  key: string;
  title: string;
  description: string | null;
  sortOrder: number;
  successSignals: unknown;
  guardrailSignals: unknown;
  createdAt: string;
  updatedAt: string;
};

type Requirement = {
  id: string;
  productId: string;
  key: string;
  kind: "FR" | "NFR";
  statement: string;
  proofHook: unknown;
  failureModes: unknown[];
  deprecatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type Workflow = {
  id: string;
  initiativeId: string;
  key: string;
  name: string;
  status: string;
  tier: string | null;
  maturityTarget: string | null;
  owner: string | null;
  requirementRefs: string[];
  createdAt: string;
  updatedAt: string;
};

type Slice = {
  id: string;
  initiativeId: string;
  key: string;
  status: string;
  maturityTag: string | null;
  demo: string | null;
  createdAt: string;
  updatedAt: string;
};

type Decision = {
  id: string;
  productId: string;
  key: string;
  title: string;
  status: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

type ViewKey =
  | "dashboard"
  | "brief"
  | "requirements"
  | "workflows"
  | "slices"
  | "build-sheets"
  | "decisions";

const navItems: Array<{ key: ViewKey; title: string; icon: any }> = [
  { key: "dashboard", title: "Dashboard", icon: Package },
  { key: "brief", title: "Product Brief", icon: FileText },
  { key: "requirements", title: "Requirements", icon: Flag },
  { key: "workflows", title: "Workflows", icon: GitBranch },
  { key: "slices", title: "Slices", icon: Layers },
  { key: "build-sheets", title: "Build Sheets", icon: ScrollText },
  { key: "decisions", title: "Decisions", icon: ScrollText },
];

function useProductRouter() {
  const getRoute = () => {
    const path = window.location.pathname;
    const parts = path.split('/').filter(Boolean);

    if (parts.length === 0) return { productId: null, view: 'dashboard' as ViewKey };

    const productId = parts[0];
    const view = (parts[1] || 'dashboard') as ViewKey;

    return { productId, view };
  };

  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const onPop = () => setRoute(getRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (view: ViewKey) => {
    if (route.productId) {
      window.history.pushState({}, '', `/${route.productId}/${view}`);
      setRoute(getRoute());
    }
  };

  const navigateToProduct = (productId: string) => {
    window.history.pushState({}, '', `/${productId}/dashboard`);
    setRoute(getRoute());
  };

  const navigateToProductSelection = () => {
    window.history.pushState({}, '', '/');
    setRoute(getRoute());
  };

  return { ...route, navigate, navigateToProduct, navigateToProductSelection };
}

export function App() {
  const { productId, view, navigate, navigateToProduct, navigateToProductSelection } = useProductRouter();

  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [initiatives, setInitiatives] = useState<InitiativeSummary[]>([]);
  const [initiativesLoading, setInitiativesLoading] = useState(false);
  const [selectedInitiativeId, setSelectedInitiativeId] = useState<string | null>(null);

  const [brief, setBrief] = useState<ProductBrief | null>(null);
  const [briefOutcomes, setBriefOutcomes] = useState<Outcome[]>([]);
  const [briefLoading, setBriefLoading] = useState(false);

  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [requirementsLoading, setRequirementsLoading] = useState(false);
  const [requirementsQuery, setRequirementsQuery] = useState("");

  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [workflowsLoading, setWorkflowsLoading] = useState(false);

  const [slices, setSlices] = useState<Slice[]>([]);
  const [slicesLoading, setSlicesLoading] = useState(false);

  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [decisionsLoading, setDecisionsLoading] = useState(false);

  const [requirementSheetOpen, setRequirementSheetOpen] = useState(false);
  const [selectedRequirement, setSelectedRequirement] = useState<RequirementData | null>(null);

  const selectedProduct = useMemo(() => {
    return products.find((p) => p.id === productId) ?? null;
  }, [products, productId]);

  const selectedInitiative = useMemo(() => {
    return initiatives.find((i) => i.id === selectedInitiativeId) ?? null;
  }, [initiatives, selectedInitiativeId]);

  async function refreshProducts() {
    setProductsLoading(true);
    const res = await client.api.products.$get();
    const json = await res.json();
    setProducts(json.data ?? []);
    setProductsLoading(false);
  }

  async function refreshInitiatives(productId: string) {
    setInitiativesLoading(true);
    // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
    const res = await client.api.products[productId].initiatives.$get();
    const json = await res.json();
    setInitiatives(json.data as any ?? []);
    setInitiativesLoading(false);
  }

  async function refreshBrief(initiativeId: string) {
    setBriefLoading(true);
    // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
    const res = await client.api.initiatives[initiativeId].brief.$get();
    const json = await res.json();
    setBrief(json?.data?.brief as any ?? null);
    setBriefOutcomes(json?.data?.outcomes as any ?? []);
    setBriefLoading(false);
  }

  async function refreshRequirements(productId: string) {
    setRequirementsLoading(true);
    // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
    const res = await client.api.products[productId].requirements.$get();
    const json = await res.json();
    setRequirements(json.data as any ?? []);
    setRequirementsLoading(false);
  }

  async function refreshWorkflows(initiativeId: string) {
    setWorkflowsLoading(true);
    // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
    const res = await client.api.initiatives[initiativeId].workflows.$get();
    const json = await res.json();
    setWorkflows(json.data as any ?? []);
    setWorkflowsLoading(false);
  }

  async function refreshSlices(initiativeId: string) {
    setSlicesLoading(true);
    // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
    const res = await client.api.initiatives[initiativeId].slices.$get();
    const json = await res.json();
    setSlices(json.data as any ?? []);
    setSlicesLoading(false);
  }

  async function refreshDecisions(productId: string) {
    setDecisionsLoading(true);
    // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
    const res = await client.api.products[productId].decisions.$get();
    const json = await res.json();
    setDecisions(json.data as any ?? []);
    setDecisionsLoading(false);
  }

  useEffect(() => {
    refreshProducts();
  }, []);

  useEffect(() => {
    if (!productId) return;
    const stored = localStorage.getItem(`product-web.initiativeId.${productId}`);
    setSelectedInitiativeId(stored);
    refreshInitiatives(productId);
  }, [productId]);

  useEffect(() => {
    setBrief(null);
    setBriefOutcomes([]);
    setRequirements([]);
    setWorkflows([]);
    setSlices([]);
    setDecisions([]);
  }, [productId, selectedInitiativeId]);

  useEffect(() => {
    if (!productId || !selectedInitiativeId) return;
    localStorage.setItem(`product-web.initiativeId.${productId}`, selectedInitiativeId);
  }, [productId, selectedInitiativeId]);

  useEffect(() => {
    if (initiativesLoading) return;
    if (initiatives.length === 0) {
      setSelectedInitiativeId(null);
      return;
    }
    if (selectedInitiativeId && initiatives.some((i) => i.id === selectedInitiativeId)) return;
    setSelectedInitiativeId(initiatives[0]!.id);
  }, [initiativesLoading, initiatives, selectedInitiativeId]);

  useEffect(() => {
    if (view === "brief" && selectedInitiativeId) refreshBrief(selectedInitiativeId);
    if (view === "requirements" && productId) refreshRequirements(productId);
    if (view === "workflows" && selectedInitiativeId) refreshWorkflows(selectedInitiativeId);
    if (view === "slices" && selectedInitiativeId) refreshSlices(selectedInitiativeId);
    if (view === "decisions" && productId) refreshDecisions(productId);
  }, [view, productId, selectedInitiativeId]);

  const filteredRequirements = useMemo(() => {
    const q = requirementsQuery.trim().toLowerCase();
    if (!q) return requirements;
    return requirements.filter((r) => {
      return (
        r.key.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.statement.toLowerCase().includes(q)
      );
    });
  }, [requirements, requirementsQuery]);

  // If no product in URL, show product selection page
  if (!productId) {
    return (
      <>
        <Toaster position="top-right" />
        <ProductSelection
          products={products}
          loading={productsLoading}
          onSelectProduct={navigateToProduct}
          onRefreshProducts={refreshProducts}
        />
      </>
    );
  }

  // Product in URL - show main app with sidebar
  return (
    <>
      <Toaster position="top-right" />
      <SidebarProvider>
        <Sidebar>
        <SidebarHeader>
          <div className="px-3 py-3 flex items-stretch gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={navigateToProductSelection}
              title="Back to products"
            >
              <ArrowLeft className="size-4" />
            </Button>
            {productId ? (
              <div className="flex-1">
                <InitiativeSwitcher
                  productId={productId}
                  initiatives={initiatives}
                  loading={initiativesLoading}
                  selectedInitiativeId={selectedInitiativeId}
                  onSelectInitiativeId={(id) => setSelectedInitiativeId(id)}
                  onCreated={(created) => {
                    refreshInitiatives(productId);
                    setSelectedInitiativeId(created.id);
                  }}
                />
              </div>
            ) : null}
          </div>
          <Separator />
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      isActive={view === item.key}
                      onClick={() => navigate(item.key)}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <div className="px-4 py-3 text-xs text-muted-foreground">Sabai Internal</div>
        </SidebarFooter>
      </Sidebar>

      <main className="flex-1 min-w-0">
        <header className="border-b bg-card">
          <div className="px-4 py-4 flex items-center gap-3">
            <SidebarTrigger />
            <div className="min-w-0">
              <h1 className="text-lg font-semibold leading-tight">
                {navItems.find((n) => n.key === view)?.title ?? "Product"}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {selectedProduct ? selectedProduct.name : "Select a product"}
                {selectedInitiative ? ` • ${selectedInitiative.name}` : ""}
              </p>
            </div>
          </div>
        </header>

        <div className="px-4 py-8">
          {view === "dashboard" ? (
            <div className="space-y-6">
                <Card>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">Initiatives</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => refreshInitiatives(productId)}
                      disabled={initiativesLoading}
                    >
                      <RefreshCw className="size-4" />
                      Refresh
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {initiativesLoading ? (
                      <p className="text-sm text-muted-foreground">Loading…</p>
                    ) : initiatives.length === 0 ? (
                      <div className="text-sm text-muted-foreground">
                        No initiatives yet. (Next step: add init-initiative UI.)
                      </div>
                    ) : (
                      <div className="border rounded-lg">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Key</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {initiatives.map((i) => (
                              <TableRow key={i.id}>
                                <TableCell className="font-mono text-xs">{i.key}</TableCell>
                                <TableCell>{i.name}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {i.status}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Separator />

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Next</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Wire the layer editors against the selected initiative (brief, requirements, workflows, slices, build sheets, ADRs).
                    </p>
                  </CardContent>
                </Card>
            </div>
          ) : view === "brief" ? (
            <Card>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">Product Brief</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => selectedInitiativeId && refreshBrief(selectedInitiativeId)}
                      disabled={!selectedInitiativeId || briefLoading}
                    >
                      <RefreshCw className="size-4" />
                      Refresh
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {!selectedInitiativeId ? (
                      <p className="text-sm text-muted-foreground">Select or create an initiative.</p>
                    ) : briefLoading ? (
                      <p className="text-sm text-muted-foreground">Loading…</p>
                    ) : !brief ? (
                      <p className="text-sm text-muted-foreground">
                        No brief found for this initiative (unexpected; `init-initiative` normally creates one).
                      </p>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{String(brief.status)}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {briefOutcomes.length} outcomes
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="text-sm font-medium">Problem statement</div>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {brief.problemStatement || "—"}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-sm font-medium">Structured fields (raw)</div>
                          <pre className="text-xs bg-muted rounded-md p-3 overflow-auto">
                            {JSON.stringify(
                              {
                                targetRoles: brief.targetRoles,
                                scopeIn: brief.scopeIn,
                                scopeOut: brief.scopeOut,
                                constraints: brief.constraints,
                                assumptions: brief.assumptions,
                                dependencies: brief.dependencies,
                                risks: brief.risks,
                                blockers: brief.blockers,
                              },
                              null,
                              2,
                            )}
                          </pre>
                        </div>

                        <div className="space-y-2">
                          <div className="text-sm font-medium">Outcomes</div>
                          {briefOutcomes.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No outcomes yet.</p>
                          ) : (
                            <div className="border rounded-lg">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Key</TableHead>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Order</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {briefOutcomes.map((o) => (
                                    <TableRow key={o.id}>
                                      <TableCell className="font-mono text-xs">{o.key}</TableCell>
                                      <TableCell>{o.title}</TableCell>
                                      <TableCell className="text-sm text-muted-foreground">
                                        {o.sortOrder}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
            </Card>
          ) : view === "requirements" ? (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-[320px]">
                      <Input
                        placeholder="Search (key, kind, statement)…"
                        value={requirementsQuery}
                        onChange={(e) => setRequirementsQuery(e.target.value)}
                      />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {requirementsLoading ? "Loading…" : `${filteredRequirements.length} requirements`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => productId && refreshRequirements(productId)}
                      disabled={!productId || requirementsLoading}
                    >
                      <RefreshCw className="size-4" />
                      Refresh
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedRequirement(null);
                        setRequirementSheetOpen(true);
                      }}
                      disabled={!productId}
                    >
                      <Plus className="size-4 mr-1" />
                      Create Requirement
                    </Button>
                  </div>
                </div>

                {requirementsLoading ? (
                  <p className="text-sm text-muted-foreground">Loading…</p>
                ) : filteredRequirements.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No requirements found.</p>
                ) : (
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Key</TableHead>
                          <TableHead>Kind</TableHead>
                          <TableHead>Statement</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRequirements.map((r) => (
                          <TableRow
                            key={r.id}
                            className="cursor-pointer hover:bg-muted/50"
                            onClick={() => {
                              setSelectedRequirement(r);
                              setRequirementSheetOpen(true);
                            }}
                          >
                            <TableCell className="font-mono text-xs">
                              <div className="flex items-center gap-2">
                                {r.key}
                                {r.deprecatedAt && (
                                  <Badge variant="outline" className="text-xs">
                                    Deprecated
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={r.kind === "FR" ? "default" : "secondary"}>
                                {r.kind}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">{r.statement}</TableCell>
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="size-8">
                                    <MoreHorizontal className="size-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedRequirement(r);
                                      setRequirementSheetOpen(true);
                                    }}
                                  >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {productId && (
                <RequirementSheet
                  productId={productId}
                  open={requirementSheetOpen}
                  onOpenChange={setRequirementSheetOpen}
                  requirement={selectedRequirement}
                  onSaved={() => {
                    refreshRequirements(productId);
                  }}
                />
              )}
            </>
          ) : view === "workflows" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => selectedInitiativeId && refreshWorkflows(selectedInitiativeId)}
                  disabled={!selectedInitiativeId || workflowsLoading}
                >
                  <RefreshCw className="size-4" />
                  Refresh
                </Button>
              </div>

              {!selectedInitiativeId ? (
                <p className="text-sm text-muted-foreground">Select or create an initiative.</p>
              ) : workflowsLoading ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : workflows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No workflows yet.</p>
              ) : (
                <div className="space-y-2">
                  {workflows.map((w) => (
                    <Item key={w.id} className="p-4 border-2 border-border rounded-lg hover:bg-muted/50 hover:border-muted-foreground/20">
                      <ItemContent>
                        <ItemTitle>
                          <span className="font-mono text-xs text-muted-foreground mr-2">{w.key}</span>
                          {w.name}
                        </ItemTitle>
                        <ItemDescription className="mt-1">
                          <div className="flex flex-wrap gap-2 items-center">
                            <Badge variant="outline">{w.status}</Badge>
                            {w.tier && (
                              <span className="text-xs text-muted-foreground">Tier: {w.tier}</span>
                            )}
                            {w.owner && (
                              <span className="text-xs text-muted-foreground">Owner: {w.owner}</span>
                            )}
                          </div>
                          {w.requirementRefs.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              <span className="text-xs text-muted-foreground">Refs:</span>
                              {w.requirementRefs.map((ref) => (
                                <Badge key={ref} variant="secondary" className="text-xs font-mono">
                                  {ref}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </ItemDescription>
                      </ItemContent>
                    </Item>
                  ))}
                </div>
              )}
            </div>
          ) : view === "slices" ? (
            <Card>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">Slices</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => selectedInitiativeId && refreshSlices(selectedInitiativeId)}
                      disabled={!selectedInitiativeId || slicesLoading}
                    >
                      <RefreshCw className="size-4" />
                      Refresh
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {!selectedInitiativeId ? (
                      <p className="text-sm text-muted-foreground">Select or create an initiative.</p>
                    ) : slicesLoading ? (
                      <p className="text-sm text-muted-foreground">Loading…</p>
                    ) : slices.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No slices yet.</p>
                    ) : (
                      <div className="border rounded-lg">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Key</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Maturity</TableHead>
                              <TableHead>Demo</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {slices.map((s) => (
                              <TableRow key={s.id}>
                                <TableCell className="font-mono text-xs">{s.key}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">{s.status}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">{s.maturityTag ?? "—"}</TableCell>
                                <TableCell className="text-sm">{s.demo ?? "—"}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
            </Card>
          ) : view === "build-sheets" ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Build Sheets</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Scaffold only.</p>
              </CardContent>
            </Card>
          ) : view === "decisions" ? (
            <Card>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">Decisions</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => productId && refreshDecisions(productId)}
                      disabled={!productId || decisionsLoading}
                    >
                      <RefreshCw className="size-4" />
                      Refresh
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {decisionsLoading ? (
                      <p className="text-sm text-muted-foreground">Loading…</p>
                    ) : decisions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No decisions yet.</p>
                    ) : (
                      <div className="border rounded-lg">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Key</TableHead>
                              <TableHead>Title</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Tags</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {decisions.map((d) => (
                              <TableRow key={d.id}>
                                <TableCell className="font-mono text-xs">{d.key}</TableCell>
                                <TableCell>{d.title}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">{d.status}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {d.tags?.length ? d.tags.join(", ") : "—"}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
            </Card>
          ) : null}
        </div>
      </main>
      </SidebarProvider>
    </>
  );
}
