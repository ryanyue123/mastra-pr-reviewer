import { createWorkflow } from '@mastra/core';
import { createAgentAnalysisSteps, mapAgentResults, type AgentConfig } from '../utils/agent-step-factory.js';
import { codeStyleAgent } from '../agents/code-style-agent.js';
import { securityAgent } from '../agents/security-agent.js';
import {
  enhancedGithubDataFetchingStep,
  summarizationStep,
  commentGenerationStep,
} from '../steps/index.js';
import {
  prInputSchema,
  workflowOutputSchema,
} from '../schemas/index.js';

// Agent registry - add new agents here!
export const PR_REVIEW_AGENTS: AgentConfig[] = [
  {
    agent: codeStyleAgent,
    stepId: 'code-style-analysis',
    name: 'Code Style Agent'
  },
  {
    agent: securityAgent,
    stepId: 'security-analysis',
    name: 'Security Agent'
  },
];


// Dynamically create agent analysis steps from the registry
const agentSteps = createAgentAnalysisSteps(PR_REVIEW_AGENTS);
const agentStepInstances = agentSteps.map(({ step }) => step);



// Create the PR review workflow
export const prReviewWorkflow = createWorkflow({
  id: 'pr-review-workflow',
  description: 'Multi-agent PR review workflow with unified context scope and automatic approval',
  inputSchema: prInputSchema,
  outputSchema: workflowOutputSchema,
})
  .then(enhancedGithubDataFetchingStep)
  .parallel(agentStepInstances)
  .map(mapAgentResults(agentSteps))
  .then(summarizationStep)
  .then(commentGenerationStep)
  .commit();