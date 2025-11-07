/**
 * GitHub API utilities for PR review operations
 */

export class GitHubUtils {
  /**
   * Post a comment to a GitHub PR
   */
  static async postComment(
    octokit: any,
    repository: any,
    prNumber: number,
    body: string
  ): Promise<{ commentId: number; success: boolean }> {
    try {
      const result = await octokit.issues.createComment({
        owner: repository.owner,
        repo: repository.name,
        issue_number: prNumber,
        body: body,
      });

      console.log('Comment posted successfully via GitHub API');
      
      return {
        commentId: result.data.id,
        success: true,
      };
    } catch (error) {
      console.error('Failed to post comment via GitHub API:', error);
      return {
        commentId: 0,
        success: false,
      };
    }
  }

  /**
   * Get repository tree structure
   */
  static async getRepositoryTree(
    octokit: any,
    repository: { owner: string; name: string },
    commitSha: string
  ): Promise<string[]> {
    try {
      const treeResponse = await octokit.git.getTree({
        owner: repository.owner,
        repo: repository.name,
        tree_sha: commitSha,
        recursive: 'true'
      });
      
      const filePaths: string[] = [];
      for (const item of treeResponse.data.tree) {
        if (item.type === 'blob' && item.path) {
          filePaths.push(item.path);
        }
      }
      
      return filePaths;
    } catch (error) {
      console.error('Failed to get repository tree:', error);
      throw new Error(`Failed to get repository tree: ${error}`);
    }
  }

  /**
   * Get file content from repository
   */
  static async getFileContent(
    octokit: any,
    repository: { owner: string; name: string },
    filepath: string
  ): Promise<{ content: string; exists: boolean }> {
    try {
      const fileResponse = await octokit.repos.getContent({
        owner: repository.owner,
        repo: repository.name, 
        path: filepath,
      });
      
      if ('content' in fileResponse.data && !Array.isArray(fileResponse.data)) {
        const content = Buffer.from(fileResponse.data.content, 'base64').toString('utf-8');
        return { content, exists: true };
      }
      
      return { content: '', exists: false };
    } catch (error) {
      return { content: '', exists: false };
    }
  }

  /**
   * Build GitHub permalink URL with optional line range
   */
  static buildPermalinkUrl(
    repository: { owner: string; name: string },
    commitSha: string,
    filename: string,
    lineRange?: { start: number; end: number }
  ): string {
    const baseUrl = `https://github.com/${repository.owner}/${repository.name}/blob/${commitSha}/${filename}`;
    
    if (lineRange) {
      return `${baseUrl}#L${lineRange.start}-L${lineRange.end}`;
    }
    
    return baseUrl;
  }

  /**
   * Build base URL for repository at specific commit
   */
  static buildRepositoryBaseUrl(
    repository: { owner: string; name: string },
    commitSha: string
  ): string {
    return `https://github.com/${repository.owner}/${repository.name}/blob/${commitSha}`;
  }

  /**
   * Get all comments from this PR (including developer responses)
   */
  static async getAllPRComments(
    octokit: any,
    repository: { owner: string; name: string },
    prNumber: number
  ): Promise<Array<{ author: string; body: string; created: string }>> {
    try {
      const comments = await octokit.issues.listComments({
        owner: repository.owner,
        repo: repository.name,
        issue_number: prNumber,
      });

      const allComments = comments.data.map((comment: any) => ({
        author: comment.user?.login || 'unknown',
        body: comment.body || '',
        created: comment.created_at,
      }));

      console.log(`📜 Found ${allComments.length} total comments on PR #${prNumber}`);
      return allComments;
    } catch (error) {
      console.error('Failed to get PR comments:', error);
      return [];
    }
  }

  /**
   * Approve a PR when it meets all requirements
   */
  static async approvePR(
    octokit: any,
    repository: { owner: string; name: string },
    prNumber: number,
    approvalMessage: string
  ): Promise<{ success: boolean; reviewId?: number }> {
    try {
      const result = await octokit.pulls.createReview({
        owner: repository.owner,
        repo: repository.name,
        pull_number: prNumber,
        event: 'APPROVE',
        body: approvalMessage,
      });

      console.log(`PR #${prNumber} approved successfully`);
      
      return {
        success: true,
        reviewId: result.data.id,
      };
    } catch (error) {
      console.error('Failed to approve PR:', error);
      return {
        success: false,
      };
    }
  }
}