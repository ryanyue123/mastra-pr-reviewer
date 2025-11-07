import { z } from 'zod';
import { summarizationSchema } from './summarization-schemas.js';

/**
 * Core workflow schemas for PR review process
 */

// Base GitHub repository schema
export const repositorySchema = z.object({
  owner: z.string(),
  name: z.string(),
});

// Changed file schema
export const changedFileSchema = z.object({
  filename: z.string(),
  status: z.string(),
  patch: z.string(),
  additions: z.number(),
  deletions: z.number(),
  changes: z.number(),
});

// Context file schema
export const contextFileSchema = z.object({
  filename: z.string(),
  content: z.string(),
  exists: z.boolean(),
  rule: z.string(),
});

// PR input schema for workflow
export const prInputSchema = z.object({
  prNumber: z.number(),
  repository: repositorySchema,
  author: z.string(),
  title: z.string(),
  description: z.string(),
  commitSha: z.string(),
  octokit: z.any(), // Probot's authenticated octokit instance
});

// Extended schema after changed files are fetched
export const prWithFilesSchema = prInputSchema.extend({
  changedFiles: z.array(changedFileSchema),
});

// Enhanced schema with context files
export const prWithContextSchema = prWithFilesSchema.extend({
  contextFiles: z.array(contextFileSchema),
});

// Agent step input schema
export const agentStepInputSchema = z.object({
  prNumber: z.number(),
  repository: repositorySchema,
  changedFiles: z.array(changedFileSchema),
  contextFiles: z.array(contextFileSchema),
  author: z.string(),
  title: z.string(),
  description: z.string(),
  commitSha: z.string(),
  octokit: z.any(), // Probot's authenticated octokit instance
});

// Summarization step input schema
export const summarizationInputSchema = z.object({
  agentResults: z.record(z.any()),
  prNumber: z.number(),
  repository: repositorySchema,
  changedFiles: z.array(z.object({
    filename: z.string(),
    status: z.string(),
    additions: z.number(),
    deletions: z.number(),
  })),
  author: z.string(),
  title: z.string(),
  octokit: z.any(),
  contextFiles: z.array(z.object({
    filename: z.string(),
    exists: z.boolean(),
  })).optional(),
});

// Comment generation step input schema
export const commentGenerationInputSchema = z.object({
  summary: summarizationSchema,
  agentResults: z.record(z.any()),
  prNumber: z.number(),
  repository: repositorySchema,
  changedFiles: z.array(z.object({
    filename: z.string(),
    status: z.string(),
    additions: z.number(),
    deletions: z.number(),
  })),
  author: z.string(),
  title: z.string(),
  octokit: z.any(),
  contextFiles: z.array(z.object({
    filename: z.string(),
    exists: z.boolean(),
  })).optional(),
});

// Final workflow output schema
export const workflowOutputSchema = z.object({
  reviewComment: z.string(),
  success: z.boolean(),
  commentId: z.number().optional(),
  approved: z.boolean().optional(),
  reviewId: z.number().optional(),
});

// PR context working memory schema
export const prContextSchema = z.object({
  contextFiles: z.array(contextFileSchema),
  changedFiles: z.array(z.object({
    filename: z.string(),
    status: z.string(),
    additions: z.number().optional(),
    deletions: z.number().optional(),
    changes: z.number().optional(),
  })),
  timestamp: z.number(),
});