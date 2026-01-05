import { serve } from "bun";
import { api } from "./api";
import homepage from "../public/index.html";

const server = serve({
  port: 3001,
  development: true,
  routes: {
    "/*": homepage,
    "/api/*": api.fetch,
  },
});

console.log(`Product web running at http://localhost:${server.port}`);
