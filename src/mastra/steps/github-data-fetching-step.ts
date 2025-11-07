import { createStep } from '@mastra/core';
import { ContextDiscoveryService } from '../services/context-discovery.js';
import { prMemory } from '../index.js';
import {
  prInputSchema,
  prWithContextSchema,
} from '../schemas/index.js';

// Enhanced GitHub Data Fetching step - now includes context discovery and global storage
export const enhancedGithubDataFetchingStep = createStep({
  id: 'enhanced-github-data-fetching',
  description: 'Fetches changed files from GitHub API and discovers context files in unified scope',
  inputSchema: prInputSchema,
  outputSchema: prWithContextSchema,
  execute: async ({ inputData, mastra }) => {
    const { prNumber, repository, octokit } = inputData;
    const logger = mastra.getLogger();
    
    // First fetch changed files
    logger.info('📂 Fetching changed files from GitHub API...');
    const filesResponse = await octokit.pulls.listFiles({
      owner: repository.owner,
      repo: repository.name,
      pull_number: prNumber,
    });

    const changedFiles = filesResponse.data.map((file: any) => ({
      filename: file.filename,
      status: file.status,
      patch: file.patch || '',
      additions: file.additions,
      deletions: file.deletions,
      changes: file.changes,
    }));

    logger.info(`Found ${changedFiles.length} changed files:`, 
      changedFiles.map(f => `${f.filename} (${f.status})`));

    // Then discover context files in the same step to ensure same scope
    const dataWithFiles = {
      ...inputData,
      changedFiles,
    };
    
    const contextService = new ContextDiscoveryService();
    const contextFiles = await contextService.gatherContextFiles(dataWithFiles);
    
    logger.info(`Enhanced step returning unified result:`, {
      contextFilesCount: contextFiles.length,
      changedFilesCount: changedFiles.length,
      hasInputData: !!inputData,
      stepId: 'enhanced-github-data-fetching'
    });
    
    const result = {
      ...dataWithFiles,
      contextFiles,
    };
    
    // CLEAN SOLUTION: Store context in structured working memory
    try {
      const threadId = `pr-review-${prNumber}`;
      const resourceId = 'pr-bot';
      
      // First ensure the thread exists
      try {
        await prMemory.createThread({
          threadId,
          resourceId,
          title: `PR #${prNumber}: ${inputData.title}`,
        });
      } catch (threadError) {
        // Thread might already exist, that's okay - continue silently
      }
      
      const contextData = {
        contextFiles,
        changedFiles,
        timestamp: Date.now(),
      };
      
      await prMemory.updateWorkingMemory({
        threadId,
        resourceId,
        workingMemory: JSON.stringify(contextData), // Serialize for storage
      });
      
      logger.info('🧠 Context stored in structured working memory:', {
        contextFilesCount: contextFiles.length,
        changedFilesCount: changedFiles.length,
      });
    } catch (memoryError) {
      logger.error('Failed to store context in working memory:', memoryError);
      throw new Error(`Failed to store context in working memory: ${memoryError}`);
    }
    
    logger.info(`Enhanced step final unified result structure:`, {
      resultKeys: Object.keys(result),
      contextFilesInResult: result.contextFiles.length,
      changedFilesInResult: result.changedFiles.length
    });
    
    return result;
  },
});