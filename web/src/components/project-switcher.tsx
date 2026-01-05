import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@sabai/ui/lib/utils";
import { Button } from "@sabai/ui/components/ui/button";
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

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
};

type ProjectSwitcherProps = {
  products: ProductSummary[];
  loading?: boolean;
  selectedProductId: string | null;
  onSelectProductId: (id: string) => void;
  onCreated?: (product: ProductSummary) => void;
  variant?: "combo" | "button";
  triggerClassName?: string;
  popoverAlign?: "start" | "end";
};

export function ProjectSwitcher({
  products,
  loading = false,
  selectedProductId,
  onSelectProductId,
  onCreated,
  variant = "combo",
  triggerClassName,
  popoverAlign = "end",
}: ProjectSwitcherProps) {
  const [open, setOpen] = useState(false);

  const selected = useMemo(() => {
    return products.find((p) => p.id === selectedProductId) ?? null;
  }, [products, selectedProductId]);

  if (variant === "button") {
    return (
      <CreateProductDialog onCreated={onCreated}>
        <Button>
          <Plus className="size-4" />
          Create product
        </Button>
      </CreateProductDialog>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-[320px] justify-between", triggerClassName)}
          disabled={loading}
        >
          <span className="truncate">
            {selected ? selected.name : loading ? "Loading…" : "Select product…"}
          </span>
          <ChevronsUpDown className="opacity-50 size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[360px] p-0" align={popoverAlign}>
        <Command>
          <CommandInput placeholder="Search products…" />
          <CommandList>
            <CommandEmpty>No products found.</CommandEmpty>
            <CommandGroup heading="Products">
              {products.map((p) => (
                <CommandItem
                  key={p.id}
                  value={`${p.name} ${p.slug}`}
                  onSelect={() => {
                    onSelectProductId(p.id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 size-4",
                      selectedProductId === p.id ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <div className="min-w-0">
                    <div className="truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.slug}</div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Actions">
              <CreateProductDialog
                onCreated={(created) => {
                  onCreated?.(created);
                  setOpen(false);
                }}
              >
                <CommandItem value="__create__">
                  <Plus className="mr-2 size-4" />
                  Create product…
                </CommandItem>
              </CreateProductDialog>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function CreateProductDialog({
  children,
  onCreated,
}: {
  children: React.ReactNode;
  onCreated?: (product: ProductSummary) => void;
}) {
  const [open, setOpen] = useState(false);
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = slug.trim().length > 0 && name.trim().length > 0 && !saving;

  async function create() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slug.trim(), name: name.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error ?? "Failed to create product");
      }

      const created = json?.data as ProductSummary | undefined;
      if (!created?.id) throw new Error("Failed to create product");

      setSlug("");
      setName("");
      onCreated?.(created);
      setOpen(false);
    } catch (err: any) {
      setError(err?.message ?? "Failed to create product");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create product</DialogTitle>
          <DialogDescription>Creates a new top-level product container.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="product-name">Name</Label>
            <Input
              id="product-name"
              placeholder="Acme"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="product-slug">Slug</Label>
            <Input
              id="product-slug"
              placeholder="acme"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Used for stable IDs and uniqueness.
            </p>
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
