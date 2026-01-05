import { app } from "./app";

const port = parseInt(process.env.PORT || "3847", 10);

const server = Bun.serve({
  port,
  fetch: app.fetch,
});

console.log(`Product API server running on http://localhost:${server.port}`);
