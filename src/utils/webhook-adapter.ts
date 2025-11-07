/**
 * Webhook adapter that converts GitHub webhook data to Mastra workflow input
 */

export class WebhookAdapter {
  /**
   * Convert GitHub PR webhook payload to workflow input data
   */
  static extractPRData(context: any) {
    const { pull_request, repository } = context.payload;
    
    return {
      prNumber: pull_request.number,
      repository: {
        owner: repository.owner.login,
        name: repository.name,
      },
      author: pull_request.user.login,
      title: pull_request.title,
      description: pull_request.body || '',
      commitSha: pull_request.head.sha,
      octokit: context.octokit,
    };
  }
}