import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { productService, readService } from "../../lib/services";
import { createProductInput, listProductsQuery, getProductParams } from "./schema";

export const productsRoute = new Hono()
  .get("/", zValidator("query", listProductsQuery), async (c) => {
    const query = c.req.valid("query");
    const data = await readService().listProducts(query);
    return c.json({ data });
  })
  .post("/", zValidator("json", createProductInput), async (c) => {
    const input = c.req.valid("json");
    const result = await productService().createProduct(input);
    return c.json({ data: result }, 201);
  })
  .get("/:id", zValidator("param", getProductParams), async (c) => {
    const { id } = c.req.valid("param");
    const data = await readService().listProducts({ limit: 1000 });
    const product = data.find((p) => p.id === id);
    if (!product) {
      return c.json({ error: "Product not found" }, 404);
    }
    return c.json({ data: product });
  });
