/**
 * Centralized schema exports for the Mastra PR reviewer
 */

// Agent schemas
export {
  problemSchema,
  improvementSchema,
  agentAnalysisSchema,
} from './agent-schemas.js';

// Workflow schemas  
export {
  repositorySchema,
  changedFileSchema,
  contextFileSchema,
  prContextSchema,
  prInputSchema,
  prWithFilesSchema,
  prWithContextSchema,
  agentStepInputSchema,
  summarizationInputSchema,
  commentGenerationInputSchema,
  workflowOutputSchema,
} from './workflow-schemas.js';

// Summarization schemas
export {
  summarizationSchema,
} from './summarization-schemas.js';