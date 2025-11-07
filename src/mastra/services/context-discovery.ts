/**
 * Language-agnostic service for discovering and gathering context files related to PR changes
 */

interface ContextFile {
  filename: string;
  content: string;
  exists: boolean;
  rule: string;
}

export class ContextDiscoveryService {
  private repoStructure: string[] = [];

  /**
   * Discover the complete repository structure using GitHub Tree API
   */
  async discoverRepositoryStructure(
    octokit: any,
    repository: { owner: string; name: string },
    commitSha: string
  ): Promise<string[]> {
    try {
      console.log('Discovering repository structure...');
      
      const treeResponse = await octokit.git.getTree({
        owner: repository.owner,
        repo: repository.name,
        tree_sha: commitSha,
        recursive: 'true'
      });
      
      this.repoStructure = [];
      for (const item of treeResponse.data.tree) {
        if (item.type === 'blob' && item.path) {
          this.repoStructure.push(item.path);
        }
      }
      
      console.log(`Repository contains ${this.repoStructure.length} files`);
      return this.repoStructure;
    } catch (error) {
      console.error('Failed to get repository structure:', error);
      return [];
    }
  }

  /**
   * Get language-agnostic context gathering rules
   */
  private getContextFiles(files: Array<{ filename: string; status: string }>): string[] {
    const contextFiles: string[] = [];
    
    // 1. Common configuration files (any language)
    const commonConfigFiles = [
      'README.md', 'README.rst', 'README.txt', 'README',
      'CHANGELOG.md', 'CHANGELOG.rst', 'CHANGELOG.txt',
      'CONTRIBUTING.md', 'LICENSE', 'LICENSE.md', 'LICENSE.txt',
      '.gitignore', '.gitattributes',
      'Dockerfile', 'docker-compose.yml', 'docker-compose.yaml',
      'Makefile', 'makefile'
    ];
    
    for (const configFile of commonConfigFiles) {
      if (this.repoStructure.includes(configFile)) {
        contextFiles.push(configFile);
      }
    }
    
    // 2. Language-specific config files (detect from changed files)
    const detectedConfigFiles = this.detectConfigFiles();
    contextFiles.push(...detectedConfigFiles);
    
    // 3. Files in same directories as changed files
    const directoryFiles = this.getDirectoryContextFiles(files);
    contextFiles.push(...directoryFiles);
    
    // 4. Test files related to changed files
    const testFiles = this.getRelatedTestFiles(files);
    contextFiles.push(...testFiles);
    
    // 5. Main/entry point files
    const entryFiles = this.getEntryPointFiles();
    contextFiles.push(...entryFiles);
    
    return [...new Set(contextFiles)];
  }

  /**
   * Detect configuration files based on what exists in the repo
   */
  private detectConfigFiles(): string[] {
    const configPatterns = [
      // JavaScript/Node.js
      'package.json', '.eslintrc.json', '.eslintrc.js', 'tsconfig.json', 'jest.config.js',
      // Python
      'requirements.txt', 'setup.py', 'pyproject.toml', 'poetry.lock', 'Pipfile',
      // PHP
      'composer.json', 'composer.lock', 'phpunit.xml',
      // Java
      'pom.xml', 'build.gradle', 'gradle.properties',
      // Ruby
      'Gemfile', 'Gemfile.lock', 'Rakefile',
      // Go
      'go.mod', 'go.sum',
      // Rust
      'Cargo.toml', 'Cargo.lock',
      // .NET
      '*.csproj', '*.sln', '*.fsproj', '*.vbproj',
      // Generic
      '.env', '.env.example', 'config.yml', 'config.yaml', 'config.json'
    ];
    
    return this.repoStructure.filter(path => 
      configPatterns.some(pattern => 
        pattern.includes('*') 
          ? path.match(new RegExp(pattern.replace('*', '.*')))
          : path === pattern || path.endsWith('/' + pattern)
      )
    );
  }

  /**
   * Get files in the same directories as changed files
   */
  private getDirectoryContextFiles(files: Array<{ filename: string; status: string }>): string[] {
    const contextFiles: string[] = [];
    const directories = new Set<string>();
    
    // Collect unique directories
    files.forEach(file => {
      const dir = file.filename.split('/').slice(0, -1).join('/');
      if (dir) {
        directories.add(dir);
      }
    });
    
    // Look for important files in those directories
    directories.forEach(dir => {
      const commonNames = ['index', 'main', 'app', 'README', 'config'];
      const possibleFiles = this.repoStructure.filter(path => 
        path.startsWith(dir + '/') && 
        commonNames.some(name => path.includes(name))
      );
      contextFiles.push(...possibleFiles.slice(0, 6)); // Limit to avoid too many files
    });
    
    return contextFiles;
  }

  /**
   * Find test files related to changed files
   */
  private getRelatedTestFiles(files: Array<{ filename: string; status: string }>): string[] {
    const testFiles: string[] = [];
    
    // Common test patterns across languages
    const testPatterns = [
      'test', 'tests', 'spec', 'specs',
      '__tests__', '__test__',
      'Test', 'Tests', 'Spec', 'Specs'
    ];
    
    files.forEach(file => {
      const baseName = file.filename.split('/').pop()?.split('.')[0] || '';
      const dir = file.filename.split('/').slice(0, -1).join('/');
      
      // Look for test files with similar names
      const relatedTests = this.repoStructure.filter(path => {
        const filename = path.split('/').pop() || '';
        return testPatterns.some(pattern => 
          filename.toLowerCase().includes(pattern.toLowerCase()) &&
          filename.toLowerCase().includes(baseName.toLowerCase())
        );
      });
      
      testFiles.push(...relatedTests);
    });
    
    return testFiles.slice(0, 5); // Limit to avoid too many files
  }

  /**
   * Find main entry point files
   */
  private getEntryPointFiles(): string[] {
    const entryPatterns = [
      'main.', 'index.', 'app.', 'server.',
      'Main.', 'Index.', 'App.', 'Server.',
      'src/main.', 'src/index.', 'src/app.',
      'lib/index.', 'lib/main.'
    ];
    
    return this.repoStructure.filter(path => 
      entryPatterns.some(pattern => path.includes(pattern))
    ).slice(0, 3); // Limit to main entry points
  }

  /**
   * Gather context files for the given PR data
   */
  async gatherContextFiles(prData: any): Promise<ContextFile[]> {
    console.log('Starting context discovery...');
    
    // First discover the repository structure
    await this.discoverRepositoryStructure(prData.octokit, prData.repository, prData.commitSha);
    
    // Get context files using language-agnostic rules
    const contextFilePaths = this.getContextFiles(prData.changedFiles);
    
    console.log(`Found ${contextFilePaths.length} potential context files`);
    
    const contextFiles: ContextFile[] = [];
    
    for (const filePath of contextFilePaths) {
      try {
        console.log(`📄 Fetching context file: ${filePath}`);
        
        const fileResponse = await prData.octokit.repos.getContent({
          owner: prData.repository.owner,
          repo: prData.repository.name,
          path: filePath,
        });
        
        if (!Array.isArray(fileResponse.data) && fileResponse.data.type === 'file') {
          const content = Buffer.from(fileResponse.data.content, 'base64').toString('utf-8');
          
          contextFiles.push({
            filename: filePath,
            content: content.length > 10000 ? content.substring(0, 10000) + '\n... (truncated)' : content,
            exists: true,
            rule: 'language-agnostic-discovery'
          });
        }
      } catch (error) {
        console.log(`⚠️  Could not fetch ${filePath}:`, error instanceof Error ? error.message : 'Unknown error');
        
        contextFiles.push({
          filename: filePath,
          content: '',
          exists: false,
          rule: 'language-agnostic-discovery'
        });
      }
    }
    
    console.log(`Context discovery complete. Found ${contextFiles.length} context files`);
    return contextFiles;
  }
}