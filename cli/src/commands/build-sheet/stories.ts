import { defineCommand } from "citty";
import { SetBuildSheetStoriesInputSchema } from "@sabai/product";
import { getServices } from "../../services";
import { loadRepoProductContext } from "../../repoContext";
import { readJsonFile } from "../../file";
import { mdHeading } from "../../output";
import { printError } from "../../errors";
import { sliceIdArg } from "../../args";

type StoryInput = {
  title: string;
  key?: string;
  description?: string;
  acceptanceCriteria?: Record<string, unknown>;
  sortOrder?: number;
  requirementKeys?: string[];
  workflowStepIds?: string[];
  tasks?: Array<{
    category: "ux" | "contract" | "data" | "backend" | "frontend" | "tests" | "telemetry" | "rollout";
    title: string;
    status?: "todo" | "in_progress" | "done" | "cancelled";
    sortOrder?: number;
  }>;
};

export const storiesCommand = defineCommand({
  meta: {
    name: "stories",
    description: "Set build sheet stories from a JSON file",
  },
  args: {
    ...sliceIdArg,
    file: {
      type: "string",
      description: `JSON file with stories array. Schema:
[
  {
    "title": "User story",       // required
    "key": "US-1",               // optional
    "description": "...",        // optional
    "sortOrder": 1,              // optional
    "acceptanceCriteria": {},    // optional
    "requirementKeys": ["FR-1"], // optional
    "workflowStepIds": ["..."],  // optional
    "tasks": [                   // optional
      {
        "title": "Task name",    // required
        "category": "backend",   // required: ux|contract|data|backend|frontend|tests|telemetry|rollout
        "status": "todo",        // optional: todo|in_progress|done|cancelled
        "sortOrder": 1           // optional
      }
    ]
  }
]`,
      required: true,
    },
  },
  async run({ args }) {
    try {
      const ctx = await loadRepoProductContext();
      const sliceId = (args["slice-id"] as string | undefined);

      if (!sliceId) {
        throw new Error("--slice-id is required");
      }

      if (!args.file) {
        throw new Error("--file is required");
      }

      const stories = await readJsonFile<StoryInput[]>(args.file as string);

      if (!Array.isArray(stories) || stories.length === 0) {
        throw new Error("File must contain a non-empty array of stories");
      }

      // Validate that all stories have titles
      for (const story of stories) {
        if (!story.title) {
          throw new Error(`Story missing required 'title' field: ${JSON.stringify(story)}`);
        }
      }

      // Normalize stories with defaults
      const normalizedStories = stories.map((s) => ({
        ...s,
        sortOrder: s.sortOrder ?? 0,
        acceptanceCriteria: s.acceptanceCriteria ?? {},
        requirementKeys: s.requirementKeys ?? [],
        workflowStepIds: s.workflowStepIds ?? [],
        tasks: (s.tasks ?? []).map((t) => ({
          ...t,
          status: t.status ?? ("todo" as const),
          sortOrder: t.sortOrder ?? 0,
        })),
      }));

      const input = {
        sliceId,
        stories: normalizedStories,
      };

      const validationResult = SetBuildSheetStoriesInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const { buildSheet } = await getServices();
      const result = await buildSheet.setBuildSheetStories(validationResult.data);

      mdHeading("Build Sheet Stories Updated");
      console.log(`- Stories set: ${result.stories}`);
      console.log("");

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
