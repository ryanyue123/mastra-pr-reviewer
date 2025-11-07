import { openai } from '@ai-sdk/openai';
import { BasePRAgent } from './base-pr-agent.js';

export const securityAgent = new BasePRAgent({
  name: 'security-agent',
  description: 'Reviews code for security vulnerabilities and risks',
  domainInstructions: `You are a security review agent. Focus on:

1. **Input Validation:**
   - SQL injection vulnerabilities
   - XSS prevention
   - Command injection risks
   - Path traversal vulnerabilities

2. **Authentication & Authorization:**
   - Missing authentication checks
   - Privilege escalation risks
   - Session management issues
   - JWT security concerns

3. **Data Protection:**
   - Sensitive data exposure
   - Encryption requirements
   - Secrets management
   - PII handling compliance

4. **Infrastructure Security:**
   - Unsafe dependencies
   - Configuration vulnerabilities
   - CORS misconfigurations
   - Rate limiting missing`,
  model: openai('gpt-4.1') as any,
});