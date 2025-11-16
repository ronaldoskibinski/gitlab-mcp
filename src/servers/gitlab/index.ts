#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { Gitlab } from "@gitbeaker/rest";

// Environment variables
const GITLAB_URL = process.env.GITLAB_URL || "https://gitlab.com";
const GITLAB_TOKEN = process.env.GITLAB_TOKEN;

if (!GITLAB_TOKEN) {
  console.error("Error: GITLAB_TOKEN environment variable is required");
  process.exit(1);
}

// Initialize GitLab client
const gitlab = new Gitlab({
  host: GITLAB_URL,
  token: GITLAB_TOKEN,
});

// Tool definitions
const tools: Tool[] = [
  {
    name: "update_merge_request_title",
    description: "Update the title of a merge request",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path (e.g., '123' or 'group/project')",
        },
        merge_request_iid: {
          type: "number",
          description: "Merge request IID (internal ID shown in GitLab UI)",
        },
        title: {
          type: "string",
          description: "New title for the merge request",
        },
      },
      required: ["project_id", "merge_request_iid", "title"],
    },
  },
  {
    name: "update_merge_request_description",
    description: "Update the description of a merge request",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path",
        },
        merge_request_iid: {
          type: "number",
          description: "Merge request IID",
        },
        description: {
          type: "string",
          description: "New description for the merge request",
        },
      },
      required: ["project_id", "merge_request_iid", "description"],
    },
  },
  {
    name: "get_merge_request_diffs",
    description: "Get the diffs of a merge request compared to a specific branch",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path",
        },
        merge_request_iid: {
          type: "number",
          description: "Merge request IID",
        },
        target_branch: {
          type: "string",
          description: "Branch to compare against (e.g., 'master' or 'main')",
          default: "master",
        },
      },
      required: ["project_id", "merge_request_iid"],
    },
  },
  {
    name: "get_merge_request_info",
    description: "Get detailed information about a merge request",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path",
        },
        merge_request_iid: {
          type: "number",
          description: "Merge request IID",
        },
      },
      required: ["project_id", "merge_request_iid"],
    },
  },
  {
    name: "add_merge_request_comment",
    description: "Add a general comment to a merge request",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path",
        },
        merge_request_iid: {
          type: "number",
          description: "Merge request IID",
        },
        comment: {
          type: "string",
          description: "Comment text (supports Markdown)",
        },
      },
      required: ["project_id", "merge_request_iid", "comment"],
    },
  },
  {
    name: "add_merge_request_diff_comment",
    description: "Add a comment to a specific line in a file within a merge request diff",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path",
        },
        merge_request_iid: {
          type: "number",
          description: "Merge request IID",
        },
        comment: {
          type: "string",
          description: "Comment text (supports Markdown)",
        },
        file_path: {
          type: "string",
          description: "Path to the file in the repository",
        },
        line_number: {
          type: "number",
          description: "Line number in the new version of the file",
        },
        line_type: {
          type: "string",
          description: "Type of line: 'new' or 'old'",
          enum: ["new", "old"],
          default: "new",
        },
      },
      required: ["project_id", "merge_request_iid", "comment", "file_path", "line_number"],
    },
  },
  {
    name: "create_merge_request",
    description: "Create a new merge request",
    inputSchema: {
      type: "object",
      properties: {
        project_id: {
          type: "string",
          description: "GitLab project ID or path",
        },
        source_branch: {
          type: "string",
          description: "Source branch name",
        },
        target_branch: {
          type: "string",
          description: "Target branch name",
        },
        title: {
          type: "string",
          description: "Merge request title",
        },
        description: {
          type: "string",
          description: "Merge request description (optional)",
        },
        remove_source_branch: {
          type: "boolean",
          description: "Remove source branch after merge",
          default: false,
        },
      },
      required: ["project_id", "source_branch", "target_branch", "title"],
    },
  },
  {
    name: "compare_merge_requests",
    description: "Compare two merge requests from different repositories (useful when abstracting code to a library)",
    inputSchema: {
      type: "object",
      properties: {
        mr1_project_id: {
          type: "string",
          description: "First merge request project ID or path",
        },
        mr1_iid: {
          type: "number",
          description: "First merge request IID",
        },
        mr2_project_id: {
          type: "string",
          description: "Second merge request project ID or path",
        },
        mr2_iid: {
          type: "number",
          description: "Second merge request IID",
        },
      },
      required: ["mr1_project_id", "mr1_iid", "mr2_project_id", "mr2_iid"],
    },
  },
];

// Server setup
const server = new Server(
  {
    name: "gitlab-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "update_merge_request_title": {
        const { project_id, merge_request_iid, title } = args as {
          project_id: string;
          merge_request_iid: number;
          title: string;
        };

        const mr = await gitlab.MergeRequests.edit(
          project_id,
          merge_request_iid,
          { title }
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  message: "Merge request title updated successfully",
                  merge_request: {
                    iid: mr.iid,
                    title: mr.title,
                    web_url: mr.web_url,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "update_merge_request_description": {
        const { project_id, merge_request_iid, description } = args as {
          project_id: string;
          merge_request_iid: number;
          description: string;
        };

        const mr = await gitlab.MergeRequests.edit(
          project_id,
          merge_request_iid,
          { description }
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  message: "Merge request description updated successfully",
                  merge_request: {
                    iid: mr.iid,
                    title: mr.title,
                    description: mr.description,
                    web_url: mr.web_url,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_merge_request_diffs": {
        const { project_id, merge_request_iid, target_branch } = args as {
          project_id: string;
          merge_request_iid: number;
          target_branch?: string;
        };

        // Get merge request details with changes
        const mr = await gitlab.MergeRequests.show(project_id, merge_request_iid);

        // Get diffs using the versions endpoint
        const diffs = await gitlab.MergeRequests.allDiffs(
          project_id,
          merge_request_iid
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  merge_request: {
                    iid: mr.iid,
                    title: mr.title,
                    source_branch: mr.source_branch,
                    target_branch: mr.target_branch,
                    web_url: mr.web_url,
                  },
                  changes: diffs,
                  stats: {
                    additions: diffs?.reduce(
                      (sum: number, change: any) =>
                        sum + (change.diff?.split("\n+").length - 1 || 0),
                      0
                    ),
                    deletions: diffs?.reduce(
                      (sum: number, change: any) =>
                        sum + (change.diff?.split("\n-").length - 1 || 0),
                      0
                    ),
                    files_changed: diffs?.length || 0,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_merge_request_info": {
        const { project_id, merge_request_iid } = args as {
          project_id: string;
          merge_request_iid: number;
        };

        const mr = await gitlab.MergeRequests.show(project_id, merge_request_iid);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  merge_request: {
                    iid: mr.iid,
                    title: mr.title,
                    description: mr.description,
                    state: mr.state,
                    source_branch: mr.source_branch,
                    target_branch: mr.target_branch,
                    author: mr.author,
                    assignees: mr.assignees,
                    reviewers: mr.reviewers,
                    labels: mr.labels,
                    created_at: mr.created_at,
                    updated_at: mr.updated_at,
                    merged_at: mr.merged_at,
                    web_url: mr.web_url,
                    has_conflicts: mr.has_conflicts,
                    work_in_progress: mr.work_in_progress,
                    draft: mr.draft,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "add_merge_request_comment": {
        const { project_id, merge_request_iid, comment } = args as {
          project_id: string;
          merge_request_iid: number;
          comment: string;
        };

        const note = await gitlab.MergeRequestNotes.create(
          project_id,
          merge_request_iid,
          comment
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  message: "Comment added successfully",
                  note: {
                    id: note.id,
                    body: note.body,
                    author: note.author,
                    created_at: note.created_at,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "add_merge_request_diff_comment": {
        const {
          project_id,
          merge_request_iid,
          comment,
          file_path,
          line_number,
          line_type = "new",
        } = args as {
          project_id: string;
          merge_request_iid: number;
          comment: string;
          file_path: string;
          line_number: number;
          line_type?: "new" | "old";
        };

        // Get the merge request to get the latest commit SHA
        const mr = await gitlab.MergeRequests.show(project_id, merge_request_iid);

        // Create a discussion on a specific line
        const position: any = {
          base_sha: mr.diff_refs?.base_sha,
          start_sha: mr.diff_refs?.start_sha,
          head_sha: mr.diff_refs?.head_sha,
          position_type: "text",
          new_path: file_path,
          old_path: file_path,
        };

        if (line_type === "new") {
          position.new_line = line_number;
        } else {
          position.old_line = line_number;
        }

        const discussion = await gitlab.MergeRequestDiscussions.create(
          project_id,
          merge_request_iid,
          comment,
          {
            position,
          }
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  message: "Diff comment added successfully",
                  discussion: {
                    id: discussion.id,
                    notes: discussion.notes,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "create_merge_request": {
        const {
          project_id,
          source_branch,
          target_branch,
          title,
          description,
          remove_source_branch = false,
        } = args as {
          project_id: string;
          source_branch: string;
          target_branch: string;
          title: string;
          description?: string;
          remove_source_branch?: boolean;
        };

        const mr = await gitlab.MergeRequests.create(
          project_id,
          source_branch,
          target_branch,
          title,
          {
            description,
            removeSourceBranch: remove_source_branch,
          }
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  message: "Merge request created successfully",
                  merge_request: {
                    iid: mr.iid,
                    title: mr.title,
                    description: mr.description,
                    source_branch: mr.source_branch,
                    target_branch: mr.target_branch,
                    web_url: mr.web_url,
                    state: mr.state,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "compare_merge_requests": {
        const { mr1_project_id, mr1_iid, mr2_project_id, mr2_iid } = args as {
          mr1_project_id: string;
          mr1_iid: number;
          mr2_project_id: string;
          mr2_iid: number;
        };

        // Get both merge requests
        const [mr1, mr2] = await Promise.all([
          gitlab.MergeRequests.show(mr1_project_id, mr1_iid),
          gitlab.MergeRequests.show(mr2_project_id, mr2_iid),
        ]);

        // Get diffs for both
        const [diffs1, diffs2] = await Promise.all([
          gitlab.MergeRequests.allDiffs(mr1_project_id, mr1_iid),
          gitlab.MergeRequests.allDiffs(mr2_project_id, mr2_iid),
        ]);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  comparison: {
                    merge_request_1: {
                      project: mr1_project_id,
                      iid: mr1.iid,
                      title: mr1.title,
                      source_branch: mr1.source_branch,
                      target_branch: mr1.target_branch,
                      web_url: mr1.web_url,
                      changes: diffs1,
                      stats: {
                        files_changed: diffs1?.length || 0,
                      },
                    },
                    merge_request_2: {
                      project: mr2_project_id,
                      iid: mr2.iid,
                      title: mr2.title,
                      source_branch: mr2.source_branch,
                      target_branch: mr2.target_branch,
                      web_url: mr2.web_url,
                      changes: diffs2,
                      stats: {
                        files_changed: diffs2?.length || 0,
                      },
                    },
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Unknown tool: ${name}` }),
            },
          ],
          isError: true,
        };
    }
  } catch (error: any) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              error: error.message,
              details: error.response?.data || error.stack,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GitLab MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
