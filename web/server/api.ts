import { Hono } from "hono";
import { api as productApi } from "./client";

// IMPORTANT: All routes must be in ONE chain for type inference to work
export const api = new Hono()
  .basePath("/api")
  .get("/health", async (c) => {
    const res = await productApi.health.$get();
    return c.json(await res.json());
  })
  .get("/products", async (c) => {
    const res = await productApi.products.$get({ query: {} });
    return c.json(await res.json());
  })
  .post("/products", async (c) => {
    const body = await c.req.json();
    const res = await productApi.products.$post({ json: body });
    return c.json(await res.json(), res.status as any);
  })
  .get("/products/:productId/initiatives", async (c) => {
    const productId = c.req.param("productId");
    const res = await productApi.initiatives.$get({
      query: { productId },
    });
    const result = await res.json();

    // Enrich with productId and timestamps for backwards compatibility
    if ("data" in result && Array.isArray(result.data)) {
      result.data = result.data.map((item: any) => ({
        ...item,
        productId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }

    return c.json(result);
  })
  .post("/products/:productId/initiatives", async (c) => {
    const productId = c.req.param("productId");
    const body = await c.req.json();
    const res = await productApi.initiatives.$post({
      json: {
        productId,
        initiative: {
          key: body?.key,
          name: body?.name,
          status: body?.status,
        },
        brief: body?.brief ?? {},
      },
    });
    const result = await res.json();

    // Transform response to match old format
    // Old format: { data: { initiative: {...}, initiativeId, productBriefId } }
    // New format: { data: { initiativeId, productBriefId } }
    if (res.ok && "data" in result) {
      const { initiativeId, productBriefId } = result.data as any;
      // Fetch the created initiative to get full details
      const initiativeRes = await productApi.initiatives[":id"].$get({
        param: { id: initiativeId },
      });
      const initiativeData = await initiativeRes.json();

      if ("data" in initiativeData) {
        const { initiative } = initiativeData.data as any;
        return c.json(
          {
            data: {
              initiative: { ...initiative, productId },
              initiativeId,
              productBriefId,
            },
          },
          res.status as any,
        );
      }
    }

    return c.json(result, res.status as any);
  })
  .get("/products/:productId/requirements", async (c) => {
    const productId = c.req.param("productId");
    const res = await productApi.requirements.$get({
      query: { productId },
    });
    const result = await res.json();

    // Enrich with productId and mock missing fields for backwards compatibility
    if ("data" in result && Array.isArray(result.data)) {
      result.data = result.data.map((item: any) => ({
        ...item,
        productId,
        proofHook: {},
        failureModes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }

    return c.json(result);
  })
  .post("/products/:productId/requirements", async (c) => {
    const productId = c.req.param("productId");
    const body = await c.req.json();
    const res = await productApi.requirements.$post({
      json: {
        productId,
        requirement: body,
      },
    });
    const result = await res.json();

    // Transform response to include full requirement data
    if (res.ok && "data" in result) {
      const { id } = result.data as any;
      return c.json(
        {
          data: {
            id,
            productId,
            key: body.key,
            kind: body.kind,
            statement: body.statement,
            proofHook: body.proofHook ?? {},
            failureModes: body.failureModes ?? [],
            deprecatedAt: body.deprecatedAt ?? null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        res.status as any,
      );
    }

    return c.json(result, res.status as any);
  })
  .get("/products/:productId/decisions", async (c) => {
    // TODO: Decisions endpoint not yet implemented in product-api
    // For now, return empty data to maintain compatibility
    return c.json({ data: [] });
  })
  .get("/initiatives/:initiativeId/brief", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    const res = await productApi.initiatives[":id"].$get({
      param: { id: initiativeId },
    });
    const result = await res.json();

    if (res.status === 404) {
      return c.json({ data: null });
    }

    // Transform the response to match the old format
    if ("data" in result) {
      const { brief, outcomes } = result.data as any;
      return c.json({ data: { brief, outcomes } });
    }

    return c.json(result, res.status as any);
  })
  .get("/initiatives/:initiativeId/workflows", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    const res = await productApi.workflows.$get({
      query: { initiativeId },
    });
    const result = await res.json();

    // Enrich with missing fields for backwards compatibility
    if ("data" in result && Array.isArray(result.data)) {
      result.data = result.data.map((item: any) => ({
        ...item,
        initiativeId,
        tier: null,
        maturityTarget: null,
        owner: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        requirementRefs: [],
      }));
    }

    return c.json(result);
  })
  .get("/initiatives/:initiativeId/slices", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    const res = await productApi.slices.$get({
      query: { initiativeId },
    });
    const result = await res.json();

    // Enrich with missing fields for backwards compatibility
    if ("data" in result && Array.isArray(result.data)) {
      result.data = result.data.map((item: any) => ({
        ...item,
        initiativeId,
        demo: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }

    return c.json(result);
  });

export type ApiType = typeof api;
