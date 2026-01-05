import { useState } from "react";
import { Plus, Package } from "lucide-react";
import { Button } from "@sabai/ui/components/ui/button";
import { client } from "../lib/api";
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
import { Item, ItemContent, ItemTitle, ItemDescription } from "@sabai/ui/components/ui/item";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@sabai/ui/components/ui/empty";

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
};

type ProductSelectionProps = {
  products: ProductSummary[];
  loading: boolean;
  onSelectProduct: (productId: string) => void;
  onRefreshProducts: () => void;
};

export function ProductSelection({
  products,
  loading,
  onSelectProduct,
  onRefreshProducts,
}: ProductSelectionProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading products...</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Package className="size-5" />
            </EmptyMedia>
            <EmptyTitle>No products yet</EmptyTitle>
            <EmptyDescription>
              Create a product to start tracking initiatives and slices.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <CreateProductDialog
              onCreated={(created) => {
                onRefreshProducts();
                onSelectProduct(created.id);
              }}
            >
              <Button>
                <Plus className="size-4 mr-2" />
                Create Product
              </Button>
            </CreateProductDialog>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Select a Product</h1>
              <p className="text-muted-foreground mt-2">
                Choose a product to view its initiatives and workflows
              </p>
            </div>
            <CreateProductDialog
              onCreated={(created) => {
                onRefreshProducts();
                onSelectProduct(created.id);
              }}
            >
              <Button>
                <Plus className="size-4 mr-2" />
                Create Product
              </Button>
            </CreateProductDialog>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Item
                key={product.id}
                className="p-6 border-2 border-border rounded-lg hover:bg-muted/50 hover:border-muted-foreground/20 cursor-pointer transition-all"
                onClick={() => onSelectProduct(product.id)}
              >
                <ItemContent>
                  <div className="flex items-center gap-3 mb-2">
                    <Package className="size-5 text-muted-foreground" />
                    <ItemTitle className="text-lg font-semibold">{product.name}</ItemTitle>
                  </div>
                  <ItemDescription className="font-mono text-xs text-muted-foreground">
                    {product.slug}
                  </ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </div>
        </div>
      </div>
    </div>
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
      const res = await client.api.products.$post({
        json: { slug: slug.trim(), name: name.trim() },
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error((json as any)?.error ?? "Failed to create product");
      }

      const json = await res.json();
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
            {saving ? "Creating..." : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
