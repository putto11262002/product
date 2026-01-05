import { loadRepoProductContext } from "./repoContext";

type ReadService = {
  listProducts(input?: { limit?: number }): Promise<Array<{ id: string; name: string }>>;
  listInitiatives(input: { productId: string; limit?: number }): Promise<Array<{ id: string; key: string }>>;
  listSlices(input: { initiativeId: string; limit?: number }): Promise<Array<{ id: string; key: string }>>;
};

export type ResolveNeeds = {
  productId?: boolean;
  initiativeId?: boolean;
  sliceId?: boolean;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function asUuid(value: unknown): string | undefined {
  const s = asString(value);
  if (!s) return undefined;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
    ? s
    : undefined;
}

export async function resolveRepoDefaults<T extends Record<string, unknown>>(
  readService: ReadService,
  rawInput: unknown,
  needs: ResolveNeeds,
): Promise<T> {
  const base = isObject(rawInput) ? rawInput : {};
  const input = {
    ...base,
    productId: asUuid(base.productId),
    productName: asString(base.productName),
    initiativeId: asUuid(base.initiativeId),
    initiativeKey: asString(base.initiativeKey),
    sliceId: asUuid(base.sliceId),
    sliceKey: asString(base.sliceKey),
  } as Record<string, unknown> & {
    productId?: string;
    productName?: string;
    initiativeId?: string;
    initiativeKey?: string;
    sliceId?: string;
    sliceKey?: string;
  };
  const loaded = await loadRepoProductContext();

  const productId = await (async () => {
    if (!needs.productId && !needs.initiativeId && !needs.sliceId) return input.productId;
    if (input.productId) return input.productId;
    if (loaded?.context.productId) return loaded.context.productId;

    const name = input.productName;
    if (!name) return undefined;

    const products = await readService.listProducts({ limit: 500 });
    const match = products.filter((p) => p.name === name);
    if (match.length === 0) {
      throw new Error(
        `Repo context product name not found in DB: name=${JSON.stringify(name)} (set productId explicitly or fix .product.json)`,
      );
    }
    if (match.length > 1) {
      throw new Error(`Multiple products matched name=${JSON.stringify(name)}; set productId explicitly`);
    }
    return match[0]!.id;
  })();

  const initiativeId = await (async () => {
    if (!needs.initiativeId && !needs.sliceId) return input.initiativeId;
    if (input.initiativeId) return input.initiativeId;

    const key = input.initiativeKey;
    if (!key) return undefined;
    if (!productId) {
      throw new Error(`Need productId to resolve initiativeKey=${JSON.stringify(key)} (set productId explicitly)`);
    }

    const initiatives = await readService.listInitiatives({ productId, limit: 500 });
    const match = initiatives.filter((i) => i.key === key);
    if (match.length === 0) {
      throw new Error(
        `Repo context initiative key not found in DB: key=${JSON.stringify(key)} (set initiativeId explicitly)`,
      );
    }
    if (match.length > 1) {
      throw new Error(`Multiple initiatives matched key=${JSON.stringify(key)}; set initiativeId explicitly`);
    }
    return match[0]!.id;
  })();

  const sliceId = await (async () => {
    if (!needs.sliceId) return input.sliceId;
    if (input.sliceId) return input.sliceId;

    const key = input.sliceKey;
    if (!key) return undefined;
    if (!initiativeId) {
      throw new Error(`Need initiativeId to resolve sliceKey=${JSON.stringify(key)} (set initiativeId explicitly)`);
    }

    const slices = await readService.listSlices({ initiativeId, limit: 500 });
    const match = slices.filter((s) => s.key === key);
    if (match.length === 0) {
      throw new Error(
        `Repo context slice key not found in DB: key=${JSON.stringify(key)} (set sliceId explicitly)`,
      );
    }
    if (match.length > 1) {
      throw new Error(`Multiple slices matched key=${JSON.stringify(key)}; set sliceId explicitly`);
    }
    return match[0]!.id;
  })();

  const resolved: Record<string, unknown> = { ...input };
  if (productId && !resolved.productId) resolved.productId = productId;
  if (initiativeId && !resolved.initiativeId) resolved.initiativeId = initiativeId;
  if (sliceId && !resolved.sliceId) resolved.sliceId = sliceId;
  return resolved as T;
}
