import { Agent } from '@mastra/core';
import { AgentInstructions } from '../utils/agent-instructions.js';

/**
 * Base class for PR review agents that automatically includes common instructions
 * for context file reading, diff analysis, and output formatting.
 */
export class BasePRAgent extends Agent {
  constructor(config: {
    name: string;
    description: string;
    domainInstructions: string;
    model: any;
  }) {
    super({
      name: config.name,
      description: config.description,
      instructions: AgentInstructions.buildFullInstructions(config.domainInstructions),
      model: config.model,
    });
  }
}