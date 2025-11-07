import { createStep } from '@mastra/core';
import { agentAnalysisSchema, agentStepInputSchema } from '../schemas/index.js';
import { AgentInstructions } from './agent-instructions.js';
import type { Agent } from '@mastra/core';
import { prMemory } from '../index.js';

/**
 * Factory function that automatically creates a workflow step from an agent
 * This eliminates the boilerplate of creating separate step definitions
 */
export function createAgentAnalysisStep(agent: Agent, stepId: string) {

  return createStep({
    id: stepId,
    description: `Agent analysis step for ${stepId}`,
    inputSchema: agentStepInputSchema,
    outputSchema: agentAnalysisSchema,
    execute: async ({ inputData, mastra }) => {
      const targetAgent = mastra.getAgent(agent.name);
      if (!targetAgent) {
        throw new Error(`Agent ${agent.name} not found`);
      }

      if (!inputData.contextFiles) {
        throw new Error(`Context files missing for agent ${agent.name}. Workflow data flow failed.`);
      }
      const agentContext = AgentInstructions.buildAgentContext(inputData, inputData.contextFiles);
      
      const result = await targetAgent.generate(
        `Analyze the provided PR changes.`,
        {
          output: agentAnalysisSchema,
          context: [{ role: 'user', content: agentContext }]
        }
      );

      return result.object;
    },
  });
}

/**
 * Registry of agents for the PR review workflow
 * Adding a new agent is as simple as adding it to this array
 */
export interface AgentConfig {
  agent: Agent;
  stepId: string;
  name: string;
}

/**
 * Create analysis steps for multiple agents at once
 */
export function createAgentAnalysisSteps(agentConfigs: AgentConfig[]) {
  return agentConfigs.map(config => ({
    step: createAgentAnalysisStep(config.agent, config.stepId),
    config
  }));
}

/**
 * Map parallel agent results for comment generation
 * This automatically handles any number of agents
 * New approach: Get context files directly from agent input data
 */
export function mapAgentResults(agentSteps: ReturnType<typeof createAgentAnalysisSteps>) {
  return async ({ getStepResult, getInitData }: any) => {
    const originalData = getInitData();
    
    console.log('Mapping agent results - retrieving context from working memory');
    
    // Get context from structured working memory - this MUST work
    const prNumber = originalData.prNumber;
    const contextDataStr = await prMemory.getWorkingMemory({
      threadId: `pr-review-${prNumber}`,
      resourceId: 'pr-bot',
    });
    
    if (!contextDataStr) {
      throw new Error(`Working memory is empty for PR ${prNumber}. Context data was not properly stored.`);
    }
    
    const contextData = JSON.parse(contextDataStr);
    if (!contextData.contextFiles || !contextData.changedFiles) {
      throw new Error(`Invalid context data structure for PR ${prNumber}. Missing contextFiles or changedFiles.`);
    }
    const contextFiles = contextData.contextFiles;
    const changedFiles = contextData.changedFiles;
    
    if (contextFiles.length === 0) {
      throw new Error(`No context files found in working memory for PR ${prNumber}. Context discovery failed.`);
    }
    
    console.log('Retrieved context from working memory:', {
      contextFilesCount: contextFiles.length,
      changedFilesCount: changedFiles.length,
      timestamp: new Date(contextData.timestamp).toISOString()
    });
    
    // Collect all agent results - this should also be reliable
    const agentResults: Record<string, any> = {};
    agentSteps.forEach(({ step, config }) => {
      const result = getStepResult(step);
      if (!result) {
        throw new Error(`Agent result missing for ${config.stepId}. Workflow execution failed.`);
      }
      agentResults[config.stepId] = result;
    });
    
    return {
      agentResults,
      prNumber: originalData.prNumber,
      repository: originalData.repository,
      changedFiles,
      author: originalData.author,
      title: originalData.title,
      octokit: originalData.octokit,
      contextFiles,
    };
  };
}