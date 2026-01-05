import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@sabai/ui/components/ui/button";
import { client } from "../lib/api";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@sabai/ui/components/ui/sheet";
import { Input } from "@sabai/ui/components/ui/input";
import { Label } from "@sabai/ui/components/ui/label";
import { Textarea } from "@sabai/ui/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@sabai/ui/components/ui/radio-group";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@sabai/ui/components/ui/collapsible";
import { Checkbox } from "@sabai/ui/components/ui/checkbox";
import { Card } from "@sabai/ui/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@sabai/ui/components/ui/select";

export type RequirementData = {
  id?: string;
  key: string;
  kind: "FR" | "NFR";
  statement: string;
  proofHook?: unknown;
  failureModes?: unknown[];
  deprecatedAt?: string | null;
};

type ProofHookData = {
  placeholder: boolean;
  notes: string;
};

type FailureModeData = {
  type: string;
  notes: string;
};

type RequirementSheetProps = {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requirement?: RequirementData | null;
  onSaved: (requirement: RequirementData) => void;
};

export function RequirementSheet({
  productId,
  open,
  onOpenChange,
  requirement,
  onSaved,
}: RequirementSheetProps) {
  const [key, setKey] = useState(requirement?.key ?? "");
  const [kind, setKind] = useState<"FR" | "NFR">(requirement?.kind ?? "FR");
  const [statement, setStatement] = useState(requirement?.statement ?? "");

  // Parse proofHook from requirement
  const parseProofHook = (hook?: unknown): ProofHookData => {
    if (!hook || typeof hook !== "object") return { placeholder: false, notes: "" };
    const obj = hook as any;
    return {
      placeholder: obj.placeholder === true,
      notes: obj.notes || "",
    };
  };

  // Parse failureModes from requirement
  const parseFailureModes = (modes?: unknown[]): FailureModeData[] => {
    if (!Array.isArray(modes)) return [];
    return modes.map((m) => {
      if (typeof m === "object" && m !== null) {
        const obj = m as any;
        return {
          type: obj.type || "validation_failed",
          notes: obj.notes || "",
        };
      }
      return { type: "validation_failed", notes: "" };
    });
  };

  const [proofHook, setProofHook] = useState<ProofHookData>(
    parseProofHook(requirement?.proofHook)
  );
  const [failureModes, setFailureModes] = useState<FailureModeData[]>(
    parseFailureModes(requirement?.failureModes)
  );
  const [isDeprecated, setIsDeprecated] = useState(!!requirement?.deprecatedAt);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const isEdit = !!requirement?.id;

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setKey(requirement?.key ?? "");
      setKind(requirement?.kind ?? "FR");
      setStatement(requirement?.statement ?? "");
      setProofHook(parseProofHook(requirement?.proofHook));
      setFailureModes(parseFailureModes(requirement?.failureModes));
      setIsDeprecated(!!requirement?.deprecatedAt);
      setError("");
      setAdvancedOpen(false);
    }
    onOpenChange(newOpen);
  };

  const handleSave = async () => {
    setError("");

    if (!key.trim()) {
      setError("Key is required");
      return;
    }

    if (!statement.trim()) {
      setError("Statement is required");
      return;
    }

    // Validate NFR cannot have failure modes
    if (kind === "NFR" && failureModes.length > 0) {
      setError("NFR requirements cannot have failure modes");
      return;
    }

    setSaving(true);

    try {
      // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
      const res = await client.api.products[productId].requirements.$post({
        json: {
          key: key.trim(),
          kind,
          statement: statement.trim(),
          proofHook: {
            placeholder: proofHook.placeholder,
            notes: proofHook.notes.trim(),
          },
          failureModes: failureModes.map((fm) => ({
            type: fm.type,
            notes: fm.notes.trim(),
          })),
          deprecatedAt: isDeprecated ? new Date().toISOString() : null,
        },
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error((json as any).error || "Failed to save requirement");
      }

      const json = await res.json();
      toast.success(isEdit ? "Requirement updated" : "Requirement created", {
        description: `${key} has been saved successfully.`,
      });
      onSaved(json.data);
      handleOpenChange(false);
    } catch (err: any) {
      setError(err.message);
      toast.error("Failed to save", {
        description: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="w-full sm:max-w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit Requirement" : "Create Requirement"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Update requirement details below."
              : "Add a new functional or non-functional requirement."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 py-4 px-6">
          <div className="space-y-2">
            <Label htmlFor="key">
              Key <span className="text-destructive">*</span>
            </Label>
            <Input
              id="key"
              placeholder="e.g., FR-1, NFR-2"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">Unique identifier for this requirement</p>
          </div>

          <div className="space-y-2">
            <Label>
              Kind <span className="text-destructive">*</span>
            </Label>
            <RadioGroup value={kind} onValueChange={(v) => setKind(v as "FR" | "NFR")} disabled={saving}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="FR" id="kind-fr" />
                <Label htmlFor="kind-fr" className="font-normal">
                  FR (Functional Requirement)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="NFR" id="kind-nfr" />
                <Label htmlFor="kind-nfr" className="font-normal">
                  NFR (Non-Functional Requirement)
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="statement">
              Statement <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="statement"
              placeholder="Describe the requirement..."
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              disabled={saving}
              className="min-h-[120px]"
            />
            <p className="text-xs text-muted-foreground text-right">
              {statement.length}/20,000
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="deprecated"
              checked={isDeprecated}
              onChange={(e) => setIsDeprecated(e.target.checked)}
              disabled={saving}
              className="h-4 w-4 rounded border-input"
            />
            <Label htmlFor="deprecated" className="font-normal">
              Mark as deprecated
            </Label>
          </div>

          <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full justify-between">
                <span>Advanced Options</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${advancedOpen ? "rotate-180" : ""}`}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-6 pt-4">
                {/* Proof Hook Section */}
                <div className="space-y-3">
                  <Label>Proof Hook</Label>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="proof-placeholder"
                      checked={proofHook.placeholder}
                      onCheckedChange={(checked) =>
                        setProofHook({ ...proofHook, placeholder: checked === true })
                      }
                      disabled={saving}
                    />
                    <Label htmlFor="proof-placeholder" className="font-normal">
                      Placeholder (define metric/event later)
                    </Label>
                  </div>
                  <Textarea
                    placeholder="Notes: how to prove this in production (events, metrics, logs, dashboards)..."
                    value={proofHook.notes}
                    onChange={(e) => setProofHook({ ...proofHook, notes: e.target.value })}
                    disabled={saving}
                    className="min-h-[80px]"
                  />
                </div>

                {/* Failure Modes Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Failure Modes</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setFailureModes([
                          ...failureModes,
                          { type: "validation_failed", notes: "" },
                        ])
                      }
                      disabled={saving || kind === "NFR"}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Failure Mode
                    </Button>
                  </div>

                  {kind === "NFR" && (
                    <p className="text-sm text-muted-foreground">
                      NFR requirements cannot have failure modes.
                    </p>
                  )}

                  {failureModes.length === 0 && kind === "FR" && (
                    <p className="text-sm text-muted-foreground">
                      No failure modes defined. Click "Add Failure Mode" to add one.
                    </p>
                  )}

                  {failureModes.map((mode, index) => (
                    <Card key={index} className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 space-y-2">
                            <Label>Type</Label>
                            <Select
                              value={mode.type}
                              onValueChange={(value) => {
                                const updated = [...failureModes];
                                updated[index] = { ...updated[index], type: value };
                                setFailureModes(updated);
                              }}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="validation_failed">
                                  Validation Failed
                                </SelectItem>
                                <SelectItem value="permission_denied">
                                  Permission Denied
                                </SelectItem>
                                <SelectItem value="conflict">Conflict</SelectItem>
                                <SelectItem value="unavailable">Unavailable</SelectItem>
                                <SelectItem value="partial_completion">
                                  Partial Completion
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              const updated = failureModes.filter((_, i) => i !== index);
                              setFailureModes(updated);
                            }}
                            disabled={saving}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="space-y-2">
                          <Label>Notes</Label>
                          <Textarea
                            value={mode.notes}
                            onChange={(e) => {
                              const updated = [...failureModes];
                              updated[index] = { ...updated[index], notes: e.target.value };
                              setFailureModes(updated);
                            }}
                            placeholder="Describe what happens in this failure case..."
                            disabled={saving}
                            className="min-h-[60px]"
                          />
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {error && (
            <div className="rounded-md bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </div>

        <SheetFooter className="px-6">
          <SheetClose asChild>
            <Button type="button" variant="outline" disabled={saving}>
              Cancel
            </Button>
          </SheetClose>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Update" : "Create"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
