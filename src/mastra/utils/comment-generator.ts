import type { z } from 'zod';
import type { summarizationSchema } from '../schemas/index.js';

type SummarizationResult = z.infer<typeof summarizationSchema>;

/**
 * Generates concise PR review comments from summarized agent results
 * Much shorter and more actionable than the original verbose approach
 */
export class CommentGenerator {
  /**
   * Generate a concise review comment from summarized results
   */
  static generateReviewComment(
    summary: SummarizationResult,
    metadata: {
      author: string;
      title: string;
      changedFiles: any[];
    }
  ): string {
    const { author, title } = metadata;

    // Build critical issues section
    const criticalIssuesSection = summary.criticalIssues.length > 0 
      ? this.buildCriticalIssuesSection(summary.criticalIssues)
      : '';

    // Build resolved issues section
    const resolvedIssuesSection = summary.previousIssuesResolved && summary.previousIssuesResolved.length > 0
      ? `\n**✅ Issues Resolved from Previous Review:**\n${summary.previousIssuesResolved.map(issue => `- ${issue}`).join('\n')}`
      : '';

    // Build improvements section
    const improvementsSection = summary.improvements.length > 0
      ? `\n**✅ What's Good:**\n${summary.improvements.map(imp => `- ${imp}`).join('\n')}`
      : '';

    // Build recommendations section
    const recommendationsSection = summary.actionableRecommendations.length > 0
      ? this.buildRecommendationsSection(summary.actionableRecommendations)
      : '';

    return `**PR Review Summary**

Hello @${author}! Here's my analysis of "${title}":

**What Changed:**
${summary.whatChanged}

**Overall Assessment:**
${summary.overallAssessment}
${resolvedIssuesSection}
${improvementsSection}
${criticalIssuesSection}
${recommendationsSection}
`;
  }

  /**
   * Build critical issues section with severity grouping
   */
  private static buildCriticalIssuesSection(issues: SummarizationResult['criticalIssues']): string {
    if (issues.length === 0) return '';

    const highSeverity = issues.filter(i => i.severity === 'high');
    const mediumSeverity = issues.filter(i => i.severity === 'medium');
    const lowSeverity = issues.filter(i => i.severity === 'low');

    let section = '\n**🚨 Issues Found:**\n';
    
    if (highSeverity.length > 0) {
      section += highSeverity.map(issue => 
        `- **${issue.category}:** ${issue.description} [→ View](${issue.githubLink})`
      ).join('\n');
    }
    
    if (mediumSeverity.length > 0) {
      if (highSeverity.length > 0) section += '\n';
      section += mediumSeverity.map(issue => 
        `- **${issue.category}:** ${issue.description} [→ View](${issue.githubLink})`
      ).join('\n');
    }
    
    if (lowSeverity.length > 0) {
      if (highSeverity.length > 0 || mediumSeverity.length > 0) section += '\n';
      section += lowSeverity.map(issue => 
        `- **${issue.category}:** ${issue.description} [→ View](${issue.githubLink})`
      ).join('\n');
    }

    return section;
  }

  /**
   * Build actionable recommendations section with priority grouping
   */
  private static buildRecommendationsSection(recommendations: SummarizationResult['actionableRecommendations']): string {
    if (recommendations.length === 0) return '';

    const highPriority = recommendations.filter(r => r.priority === 'high');
    const mediumPriority = recommendations.filter(r => r.priority === 'medium');
    const lowPriority = recommendations.filter(r => r.priority === 'low');

    let section = '\n**Recommended Actions:**\n';

    if (highPriority.length > 0) {
      section += highPriority.map(rec => 
        `- **${rec.category}:** ${rec.description}`
      ).join('\n');
    }

    if (mediumPriority.length > 0) {
      if (highPriority.length > 0) section += '\n';
      section += mediumPriority.map(rec => 
        `- **${rec.category}:** ${rec.description}`
      ).join('\n');
    }

    if (lowPriority.length > 0) {
      if (highPriority.length > 0 || mediumPriority.length > 0) section += '\n';
      section += lowPriority.map(rec => 
        `- **${rec.category}:** ${rec.description}`
      ).join('\n');
    }

    return section;
  }
}