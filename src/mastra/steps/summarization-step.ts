import { createStep } from '@mastra/core';
import { GitHubUtils } from '../utils/github-utils.js';
import { PR_REVIEW_AGENTS } from '../workflows/pr-review-workflow.js';
import {
  summarizationInputSchema,
  summarizationSchema,
} from '../schemas/index.js';

// Summarization step - consolidates verbose agent results into concise summary
export const summarizationStep = createStep({
  id: 'summarization',
  description: 'Consolidates multiple agent analysis results into a concise, actionable summary',
  inputSchema: summarizationInputSchema,
  outputSchema: summarizationInputSchema.extend({
    summary: summarizationSchema,
  }),
  execute: async ({ inputData, mastra }) => {
    const { agentResults, prNumber, repository, changedFiles, author, title, contextFiles } = inputData;
    const logger = mastra.getLogger();
    
    logger.info('Starting summarization of agent results...');
    
    // Get previous comments from this PR for context
    const previousComments = await GitHubUtils.getAllPRComments(
      inputData.octokit,
      { owner: repository.owner, name: repository.name },
      prNumber
    );
    
    // Build context for summarization agent
    const agentSummaries = Object.entries(agentResults).map(([stepId, result]) => {
      const agentConfig = PR_REVIEW_AGENTS.find(config => config.stepId === stepId);
      return `**${agentConfig?.name || stepId}:**
Summary: ${result.summary}
Problems: ${JSON.stringify(result.problems || [], null, 2)}
Improvements: ${JSON.stringify(result.improvements || [], null, 2)}
Suggestions: ${JSON.stringify(result.suggestions || [], null, 2)}`;
    }).join('\n\n');

    const contextFilesForSummary = contextFiles || [];
    
    // Build previous comments context
    const previousCommentsContext = previousComments.length > 0 
      ? `\nPREVIOUS PR COMMENTS:
${previousComments.map((comment, index) => 
  `${index + 1}. **${comment.author}** (${comment.created}):
${comment.body.substring(0, 1000)}${comment.body.length > 1000 ? '...' : ''}`
).join('\n\n')}`
      : '\nPREVIOUS PR COMMENTS: None';

    const summarizationContext = `
TASK: Analyze the following multiple agent reports for PR "${title}" and create a concise, non-redundant summary.

PR DETAILS:
- Author: ${author}
- Files Changed: ${changedFiles.map(f => `${f.filename} (${f.status}, +${f.additions}/-${f.deletions})`).join(', ')}
- Context Files Found: ${contextFilesForSummary.length}

AGENT ANALYSIS RESULTS:
${agentSummaries}
${previousCommentsContext}

`;

    const summaryAgent = mastra.getAgent('summarization-agent');
    if (!summaryAgent) {
      throw new Error('Summarization agent not found');
    }

    const result = await summaryAgent.generate(
      'Consolidate these agent analysis results into a concise summary.',
      {
        output: summarizationSchema,
        context: [{ role: 'user', content: summarizationContext }]
      }
    );

    logger.info('Summarization completed:', {
      criticalIssuesCount: result.object.criticalIssues.length,
      improvementsCount: result.object.improvements.length,
      recommendationsCount: result.object.actionableRecommendations.length,
    });

    return {
      summary: result.object,
      ...inputData, // Pass through all original data
    };
  },
});