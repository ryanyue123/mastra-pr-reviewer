/**
 * Shared instructions and utilities for PR review agents
 */

export class AgentInstructions {
  /**
   * Get common context file reading instructions
   */
  static getContextFileInstructions(repository: { owner: string; name: string }, commitSha: string): string {
    return `
CRITICAL INSTRUCTIONS for referencing context files:
1. The content above includes line numbers (e.g., "25: return { error: message };")
2. When you see a pattern you want to reference, use the EXACT line numbers shown
3. Create GitHub permalinks with LINE RANGES for better context using this format: https://github.com/${repository.owner}/${repository.name}/blob/${commitSha}/filename#L[start-line]-L[end-line]
4. For example, if you see "25: return { error: message };" in validation.js, reference it with surrounding context as:
   https://github.com/${repository.owner}/${repository.name}/blob/${commitSha}/src/utils/validation.js#L23-L27
5. Use 3-5 line ranges to show the full context around the relevant code
6. ALWAYS quote the exact code from the context files to prove you're using them`;
  }

  /**
   * Get common diff analysis rules
   */
  static getDiffAnalysisRules(): string {
    return `
CRITICAL ANALYSIS RULES:
- "problems": ONLY when NEW code (+ lines) violates rules within your domain
- "improvements": When NEW code (+ lines) FIXES issues from OLD code (- lines) within your domain
- "approved": Set to true ONLY if you would approve this PR based on your domain analysis
  - Set to false if there are any domain-specific issues that prevent approval
  - Consider the severity and impact of issues in your domain
- FOCUS ON THIS PR: Only report issues that can be fixed by changes to THIS PR
- INCLUDE ALL PROBLEMS: Always report all issues that prevent approval of this PR
- AVOID GENERAL ADVICE: Don't suggest project-wide changes or improvements to other files

IMPORTANT: Stay strictly within your domain and focus only on getting THIS PR approved.
Your approval vote directly affects whether the PR gets auto-approved.`;
  }

  /**
   * Get context-aware analysis instructions
   */
  static getContextAwareInstructions(): string {
    return `
**Context-Driven Analysis:**
- Examine utilities, test files, and existing implementations for established patterns
- Reference dependencies to understand project architecture
- Compare patterns across different files in context
- Check test files to understand expected patterns and coverage`;
  }

  /**
   * Get output format instructions
   */
  static getOutputFormatInstructions(): string {
    return `
Keep context references brief and avoid duplicating code that will be shown in GitHub embeds.`;
  }

  /**
   * Build complete agent instructions by combining domain-specific with common instructions
   */
  static buildFullInstructions(domainInstructions: string): string {
    return `${domainInstructions}

${AgentInstructions.getContextAwareInstructions()}

${AgentInstructions.getDiffAnalysisRules()}

${AgentInstructions.getOutputFormatInstructions()}`;
  }

  /**
   * Build agent context with data that will be passed to agents during execution
   */
  static buildAgentContext(
    inputData: any,
    contextFiles: any[]
  ): string {
    const { prNumber, repository, changedFiles, author, title, commitSha } = inputData;

    return `PR Data:
Repository: ${repository.owner}/${repository.name}
PR #${prNumber}: ${title}
Author: ${author}
GitHub Base URL: https://github.com/${repository.owner}/${repository.name}/blob/${commitSha}

Changed Files:
${changedFiles.map(f => `- ${f.filename} (${f.status}, +${f.additions}/-${f.deletions})`).join('\n')}

File patches:
${changedFiles.map(f => `
=== ${f.filename} ===
${f.patch}
`).join('\n')}

Context Files Found:
${contextFiles ? contextFiles.filter(f => f.exists).map(f => `
=== ${f.filename} (found via ${f.rule} rule) ===
GitHub URL: https://github.com/${repository.owner}/${repository.name}/blob/${commitSha}/${f.filename}
Content with line numbers:
${f.content}
`).join('\n') : 'No context files found'}

${AgentInstructions.getContextFileInstructions(repository, commitSha)}`;
  }
}