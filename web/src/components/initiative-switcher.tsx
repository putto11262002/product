import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@sabai/ui/lib/utils";
import { Button } from "@sabai/ui/components/ui/button";
import { client } from "../lib/api";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@sabai/ui/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@sabai/ui/components/ui/dialog";
import { Input } from "@sabai/ui/components/ui/input";
import { Label } from "@sabai/ui/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@sabai/ui/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@sabai/ui/components/ui/select";

export type InitiativeSummary = {
  id: string;
  productId: string;
  key: string;
  name: string;
  status: "planned" | "active" | "shipped" | "archived";
};

type InitiativeSwitcherProps = {
  productId: string;
  initiatives: InitiativeSummary[];
  loading?: boolean;
  selectedInitiativeId: string | null;
  onSelectInitiativeId: (id: string) => void;
  onCreated?: (initiative: InitiativeSummary) => void;
};

export function InitiativeSwitcher({
  productId,
  initiatives,
  loading = false,
  selectedInitiativeId,
  onSelectInitiativeId,
  onCreated,
}: InitiativeSwitcherProps) {
  const [open, setOpen] = useState(false);

  const selected = useMemo(() => {
    return initiatives.find((i) => i.id === selectedInitiativeId) ?? null;
  }, [initiatives, selectedInitiativeId]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[280px] justify-between gap-2"
          disabled={loading || !productId}
        >
          <span className="truncate min-w-0 flex-1">
            {selected
              ? `${selected.name} (${selected.key})`
              : loading
                ? "Loading…"
                : "Select initiative…"}
          </span>
          <ChevronsUpDown className="opacity-50 size-4 shrink-0 ml-auto" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search initiatives…" />
          <CommandList>
            <CommandEmpty>No initiatives found.</CommandEmpty>
            <CommandGroup heading="Initiatives">
              {initiatives.map((i) => (
                <CommandItem
                  key={i.id}
                  value={`${i.name} ${i.key}`}
                  onSelect={() => {
                    onSelectInitiativeId(i.id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 size-4",
                      selectedInitiativeId === i.id ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <div className="min-w-0">
                    <div className="truncate">{i.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {i.key} • {i.status}
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Actions">
              <CreateInitiativeDialog
                productId={productId}
                onCreated={(created) => {
                  onCreated?.(created);
                  setOpen(false);
                }}
              >
                <CommandItem value="__create__">
                  <Plus className="mr-2 size-4" />
                  Create initiative…
                </CommandItem>
              </CreateInitiativeDialog>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function CreateInitiativeDialog({
  children,
  productId,
  onCreated,
}: {
  children: React.ReactNode;
  productId: string;
  onCreated?: (initiative: InitiativeSummary) => void;
}) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<InitiativeSummary["status"]>("planned");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = key.trim().length > 0 && name.trim().length > 0 && !saving;

  async function create() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      // @ts-expect-error - Dynamic path parameters not fully supported in Hono RPC type inference
      const res = await client.api.products[productId].initiatives.$post({
        json: { key: key.trim(), name: name.trim(), status },
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error((json as any)?.error ?? "Failed to create initiative");
      }

      const json = await res.json();
      const created = json?.data?.initiative as InitiativeSummary | undefined;
      if (!created?.id) throw new Error("Failed to create initiative");

      setKey("");
      setName("");
      setStatus("planned");
      onCreated?.(created);
      setOpen(false);
    } catch (err: any) {
      setError(err?.message ?? "Failed to create initiative");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create initiative</DialogTitle>
          <DialogDescription>
            Creates an initiative and an initial product brief (draft).
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="initiative-name">Name</Label>
            <Input
              id="initiative-name"
              placeholder="Initiative 2026-01"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="initiative-key">Key</Label>
            <Input
              id="initiative-key"
              placeholder="2026-01"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as any)}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="planned">planned</SelectItem>
                <SelectItem value="active">active</SelectItem>
                <SelectItem value="shipped">shipped</SelectItem>
                <SelectItem value="archived">archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={create} disabled={!canSave}>
            {saving ? "Creating…" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

