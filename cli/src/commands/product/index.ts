import { defineCommand } from "citty";
import { createCommand } from "./create";
import { listCommand } from "./list";

export const productCommand = defineCommand({
  meta: {
    name: "product",
    description: "Manage products",
  },
  subCommands: {
    create: createCommand,
    list: listCommand,
  },
});
