import { Probot } from "probot";
import { mastra } from "./mastra/index.js";
import { WebhookAdapter } from "./utils/webhook-adapter.js";

/**
 * Shared function to process PR reviews for different webhook events
 */
async function processPRReview(context: any, eventType: string) {
  const logger = mastra.getLogger();
  
  try {
    // Extract PR data using webhook adapter
    const prData = WebhookAdapter.extractPRData(context);
    
    logger.info(`Processing ${eventType} PR #${prData.prNumber}: ${prData.title}`);
    logger.info('PR Data extracted:', {
      pr: prData.prNumber,
      repo: `${prData.repository.owner}/${prData.repository.name}`,
      author: prData.author,
      title: prData.title.substring(0, 50) + '...',
    });

    // Get the PR review workflow from Mastra
    logger.info('Looking up workflow: prReviewWorkflow');
    const workflow = mastra.getWorkflow('prReviewWorkflow');
    if (!workflow) {
      logger.error('PR Review workflow not found');
      return;
    }
    logger.info('Workflow found successfully');

    // Create and start workflow run
    logger.info('Creating workflow run...');
    const run = await workflow.createRunAsync();
    logger.info(`Starting Mastra PR review workflow for ${eventType} PR...`);
    
    const result = await run.start({
      inputData: prData
    });

    if (result.status === 'success') {
      logger.info(`Mastra PR review workflow completed successfully for ${eventType} PR`);
      logger.info('Review result:', result.result);
    } else {
      logger.error(`Mastra PR review workflow failed for ${eventType} PR:`, { status: result.status });
      if (result.status === 'failed') {
        logger.error('Error details:', { error: (result as any).error });
      }
    }

  } catch (error) {
    logger.error(`Error processing ${eventType} PR:`, { 
      error: error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name
      } : error 
    });
  }
}

export default (app: Probot) => {
  // Handle PR opened events
  app.on("pull_request.opened", async (context) => {
    await processPRReview(context, "opened");
  });

  // Handle PR updates (new commits)
  app.on("pull_request.synchronize", async (context) => {
    await processPRReview(context, "updated");
  });

  // Handle PR title/description edits
  app.on("pull_request.edited", async (context) => {
    await processPRReview(context, "edited");
  });

  mastra.getLogger().info('PR Review Bot initialized and listening for webhooks');
};
