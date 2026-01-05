import { z } from "zod";

export const createProductInput = z.object({
  slug: z.string().min(1).max(200).optional(),
  name: z.string().min(1).max(500),
});

export const listProductsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getProductParams = z.object({
  id: z.string().uuid(),
});
