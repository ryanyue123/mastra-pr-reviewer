import { z } from 'zod';

/**
 * Schemas for the summarization agent
 */

export const summarizationSchema = z.object({
  whatChanged: z.string().describe("Factual 1-2 sentence description of what the code changes actually do (not opinions)"),
  overallAssessment: z.string().describe("Opinion-based assessment of the impact/quality of these changes"),
  previousIssuesResolved: z.array(z.string()).describe("List of issues from previous reviews that have been fixed in this update"),
  criticalIssues: z.array(z.object({
    category: z.string(),
    description: z.string(),
    githubLink: z.string(),
    severity: z.enum(['high', 'medium', 'low']),
  })),
  improvements: z.array(z.string()), 
  actionableRecommendations: z.array(z.object({
    priority: z.enum(['high', 'medium', 'low']),
    description: z.string(),
    category: z.string(),
  })),
  contextSummary: z.string().describe("Brief note about context analysis (for internal use)"),
});