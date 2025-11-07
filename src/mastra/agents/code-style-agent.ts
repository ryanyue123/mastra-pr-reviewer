import { openai } from '@ai-sdk/openai';
import { BasePRAgent } from './base-pr-agent.js';

export const codeStyleAgent = new BasePRAgent({
  name: 'code-style-agent',
  description: 'Reviews code style, formatting, and consistency issues',
  domainInstructions: `You are a code style review agent. Focus on:

1. **Code Formatting:**
   - Indentation consistency based on project settings
   - Missing semicolons or trailing commas per linting rules
   - Spacing around operators
   - Line length issues

2. **Naming Conventions:**
   - Variable and function naming consistency with existing codebase
   - Naming pattern consistency based on project patterns
   - Compare naming patterns with similar files in context

3. **Response Format Consistency:**
   - Check if formats match patterns in other files or utilities
   - Ensure consistent property names across the codebase

4. **Project-Specific Style:**
   - Reference project files for type and dependencies
   - Check existing files for established patterns`,
  model: openai('gpt-4.1') as any,
});