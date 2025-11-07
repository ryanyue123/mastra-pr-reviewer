import { createStep } from '@mastra/core';
import { GitHubUtils } from '../utils/github-utils.js';
import { CommentGenerator } from '../utils/comment-generator.js';
import {
  commentGenerationInputSchema,
  workflowOutputSchema,
} from '../schemas/index.js';

// Comment Generation step - now uses summarized results
export const commentGenerationStep = createStep({
  id: 'comment-generation',
  description: 'Generates final PR review comment from summarized results and approves if ready',
  inputSchema: commentGenerationInputSchema,
  outputSchema: workflowOutputSchema,
  execute: async ({ inputData, mastra }) => {
    const { summary, prNumber, repository, changedFiles, author, title, octokit } = inputData;
    const logger = mastra.getLogger();
    
    logger.info('Generating concise review comment from summary:', {
      criticalIssues: summary.criticalIssues.length,
      improvements: summary.improvements.length,
      recommendations: summary.actionableRecommendations.length,
    });

    // Generate concise review comment using summarized results
    const reviewComment = CommentGenerator.generateReviewComment(
      summary,
      { author, title, changedFiles }
    );

    logger.info('Concise review comment generated successfully');

    // Use GitHub utilities to post the comment
    const commentResult = await GitHubUtils.postComment(octokit, repository, prNumber, reviewComment);
    
    // Check if PR should be approved (all agents voted yes)
    const agentApprovals = Object.values(inputData.agentResults).map(result => result.approved);
    const allAgentsApprove = agentApprovals.every(approved => approved === true);
    const shouldApprove = allAgentsApprove;
    let approved = false;
    let reviewId: number | undefined;

    if (shouldApprove) {
      logger.info('All agents approved - approving PR', { 
        agentApprovals: Object.entries(inputData.agentResults).reduce((acc, [stepId, result]) => ({ ...acc, [stepId]: result.approved }), {})
      });
      const approvalMessage = ``;

      const approvalResult = await GitHubUtils.approvePR(
        octokit,
        { owner: repository.owner, name: repository.name },
        prNumber,
        approvalMessage
      );

      approved = approvalResult.success;
      reviewId = approvalResult.reviewId;

      if (approved) {
        logger.info('PR approved successfully');
      } else {
        logger.warn('Failed to approve PR');
      }
    } else {
      const rejectedAgents = Object.entries(inputData.agentResults)
        .filter(([_, result]) => result.approved === false)
        .map(([stepId, _]) => stepId);
      logger.info('PR not approved - some agents rejected', { 
        rejectedAgents,
        agentApprovals: Object.entries(inputData.agentResults).reduce((acc, [stepId, result]) => ({ ...acc, [stepId]: result.approved }), {})
      });
    }
    
    return {
      reviewComment,
      success: commentResult.success,
      commentId: commentResult.commentId,
      approved,
      reviewId,
    };
  },
});