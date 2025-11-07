import { z } from 'zod';

/**
 * Shared schemas for PR review agents
 */

export const problemSchema = z.object({
  description: z.string(),
  filename: z.string().describe("REQUIRED: The filename in the PR where the problem exists"),
  lineNumber: z.number().optional().describe("Line number in the PR file where the problem occurs"),
  contextReference: z.string().describe("Brief reference to context file rule or pattern (avoid long code quotes)"),
  githubLink: z.string().describe("GitHub permalink to the PROBLEM CODE in the PR file")
});

export const improvementSchema = z.object({
  description: z.string(),
  contextReference: z.string().describe("Brief reference to context file pattern being followed (avoid long code quotes)")
});

export const agentAnalysisSchema = z.object({
  problems: z.array(problemSchema),
  improvements: z.array(improvementSchema),
  suggestions: z.array(z.string()),
  summary: z.string(),
  approved: z.boolean().describe("Whether this agent thinks the PR should be approved based on its domain analysis"),
});