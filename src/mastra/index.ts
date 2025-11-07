
import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { Memory } from '@mastra/memory';
import { prReviewWorkflow } from './workflows/pr-review-workflow.js';
import { codeStyleAgent } from './agents/code-style-agent.js';
import { securityAgent } from './agents/security-agent.js';
import { summarizationAgent } from './agents/summarization-agent.js';
import { prContextSchema } from './schemas/index.js';

export const mastra = new Mastra({
  workflows: { 
    prReviewWorkflow,
  },
  agents: {
    'code-style-agent': codeStyleAgent,
    'security-agent': securityAgent,
    'summarization-agent': summarizationAgent,
  },
  storage: new LibSQLStore({
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});

// Create a separate memory instance for PR context management
export const prMemory = new Memory({
  storage: new LibSQLStore({
    url: ":memory:",
  }),
  options: {
    workingMemory: {
      enabled: true,
      schema: prContextSchema, // Use structured schema instead of markdown template
      scope: 'thread', // Each PR gets its own context thread
    },
  },
});
