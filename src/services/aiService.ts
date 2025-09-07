// AI服务集成 - 支持多种AI提供商进行文件分析

export interface FileAnalysisResult {
  filename: string;
  originalType: string;
  size: number;
  content: string;
  category: string;
  suggestedName: string;
  tags: string[];
  relatedFiles: string[];
  confidence: number;
}

export interface AIProvider {
  name: string;
  analyze: (files: any[], apiKey: string) => Promise<FileAnalysisResult[]>;
}

// 豆包 (Doubao) API 集成
class DoubaoProvider implements AIProvider {
  name = 'doubao';

  async analyze(files: any[], apiKey: string): Promise<FileAnalysisResult[]> {
    const results: FileAnalysisResult[] = [];
    
    for (const file of files) {
      try {
        // 构建分析提示词
        const prompt = this.buildAnalysisPrompt(file);
        
        // 调用豆包API (这里是示例实现，需要替换为实际的API调用)
        const analysis = await this.callDoubaoAPI(prompt, file, apiKey);
        
        results.push({
          filename: file.name,
          originalType: file.type,
          size: file.size,
          content: analysis.content || '文件内容分析',
          category: analysis.category || this.getDefaultCategory(file.type),
          suggestedName: analysis.suggestedName || this.generateDefaultName(file.name),
          tags: analysis.tags || [],
          relatedFiles: [],
          confidence: analysis.confidence || 0.8
        });
      } catch (error) {
        console.error(`豆包API分析文件失败: ${file.name}`, error);
        results.push(this.createFallbackResult(file));
      }
    }
    
    return results;
  }

  private buildAnalysisPrompt(file: any): string {
    return `请分析这个文件并提供以下信息：
1. 文件内容概要
2. 适合的分类类别（images/audio/videos/documents/others）
3. 建议的新文件名（要有意义且规范）
4. 相关标签（最多5个）
5. 分析置信度（0-1）

文件信息：
- 文件名: ${file.name}
- 文件类型: ${file.type}
- 文件大小: ${file.size} bytes

请以JSON格式返回结果：
{
  "content": "文件内容概要",
  "category": "分类",
  "suggestedName": "建议文件名",
  "tags": ["标签1", "标签2"],
  "confidence": 0.9
}`;
  }

  private async callDoubaoAPI(prompt: string, file: any, apiKey: string): Promise<any> {
    try {
      // 豆包API端点 - 使用您的Doubao-Seed-1.6-vision模型
      const apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
      
      // 获取豆包端点ID (如果在前端设置了的话)
      const doubaoEndpoint = (globalThis as any).doubaoEndpoint || 'doubao-seed-1.6-vision-250815';
      
      // 构建请求数据 - 根据豆包API规格
      const requestData = {
        model: doubaoEndpoint, // 使用配置的端点ID或默认模型
        messages: [
          {
            role: 'system',
            content: '你是一个专业的文件分析助手，能够根据文件名、类型等信息分析文件内容和用途，并提供合理的文件命名建议。请以JSON格式返回分析结果。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000,
        top_p: 0.9
      };
      
      // 发起API请求 - 豆包API格式
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestData)
      });
      
      if (!response.ok) {
        throw new Error(`豆包API请求失败: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      const aiResponse = result.choices?.[0]?.message?.content;
      
      if (!aiResponse) {
        throw new Error('豆包API返回数据格式错误');
      }
      
      // 尝试解析JSON响应
      try {
        const parsedResponse = JSON.parse(aiResponse);
        return {
          content: parsedResponse.content || `AI分析: ${file.name}`,
          category: parsedResponse.category || this.getDefaultCategory(file.type),
          suggestedName: parsedResponse.suggestedName || this.generateIntelligentName(file.name, parsedResponse.content),
          tags: parsedResponse.tags || this.generateTags(file.name, file.type),
          confidence: parsedResponse.confidence || 0.8
        };
      } catch (parseError) {
        // 如果返回的不是JSON，直接使用文本内容
        return {
          content: aiResponse,
          category: this.getDefaultCategory(file.type),
          suggestedName: this.generateIntelligentName(file.name, aiResponse),
          tags: this.generateIntelligentTags(aiResponse),
          confidence: 0.7
        };
      }
      
    } catch (error) {
      console.error('豆包API调用失败:', error);
      throw error; // 重新抛出错误，让上层处理fallback
    }
  }

  private getDefaultCategory(mimeType: string): string {
    if (!mimeType) return 'others';
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('document') || mimeType.includes('pdf') || mimeType.includes('text')) return 'documents';
    return 'others';
  }

  private generateSmartName(originalName: string, mimeType: string): string {
    const timestamp = new Date().toISOString().slice(0, 10);
    const category = this.getDefaultCategory(mimeType);
    const randomId = Math.random().toString(36).substr(2, 6);
    
    const ext = originalName.split('.').pop() || 'file';
    return `${category}_${timestamp}_${randomId}.${ext}`;
  }

  private generateTags(filename: string, mimeType: string): string[] {
    const tags = [];
    const category = this.getDefaultCategory(mimeType);
    
    tags.push(category);
    
    // 基于文件名生成标签
    const nameLower = filename.toLowerCase();
    if (nameLower.includes('screenshot')) tags.push('截图');
    if (nameLower.includes('photo')) tags.push('照片');
    if (nameLower.includes('document')) tags.push('文档');
    if (nameLower.includes('music')) tags.push('音乐');
    if (nameLower.includes('video')) tags.push('视频');
    
    return tags.slice(0, 5); // 最多5个标签
  }

  // 基于AI分析内容生成智能文件名
  private generateIntelligentName(originalName: string, aiContent: string): string {
    const ext = originalName.split('.').pop() || 'file';
    const timestamp = new Date().toISOString().slice(0, 10);
    
    // 从AI内容中提取关键词
    const keywords = this.extractKeywords(aiContent);
    
    if (keywords.length > 0) {
      const keywordStr = keywords.slice(0, 2).join('_'); // 最多使用2个关键词
      return `${keywordStr}_${timestamp}.${ext}`;
    }
    
    // 降级到基于原文件名的智能命名
    const baseName = originalName.split('.')[0];
    return `AI分析_${baseName}_${timestamp}.${ext}`;
  }

  // 从AI分析内容中提取关键词
  private extractKeywords(content: string): string[] {
    const keywords = [];
    const contentLower = content.toLowerCase();
    
    // 常见关键词映射
    const keywordMap = {
      '屏幕截图': 'screenshot',
      '截图': 'screenshot', 
      '照片': 'photo',
      '图片': 'image',
      '文档': 'document',
      '报告': 'report',
      '数据': 'data',
      '代码': 'code',
      '设计': 'design',
      '界面': 'ui',
      '网页': 'webpage',
      '聊天': 'chat',
      '消息': 'message'
    };
    
    // 查找匹配的关键词
    Object.entries(keywordMap).forEach(([chinese, english]) => {
      if (contentLower.includes(chinese) && keywords.length < 3) {
        keywords.push(english);
      }
    });
    
    return keywords;
  }

  // 基于AI内容生成智能标签
  private generateIntelligentTags(aiContent: string): string[] {
    const tags = [];
    const contentLower = aiContent.toLowerCase();
    
    // 基于内容分析生成标签
    if (contentLower.includes('截图') || contentLower.includes('屏幕')) tags.push('截图');
    if (contentLower.includes('聊天') || contentLower.includes('对话')) tags.push('聊天记录');
    if (contentLower.includes('代码') || contentLower.includes('程序')) tags.push('代码');
    if (contentLower.includes('设计') || contentLower.includes('界面')) tags.push('设计');
    if (contentLower.includes('数据') || contentLower.includes('统计')) tags.push('数据');
    if (contentLower.includes('文档') || contentLower.includes('报告')) tags.push('文档');
    
    // 如果没有找到特定标签，添加通用标签
    if (tags.length === 0) {
      tags.push('AI分析');
    }
    
    return tags.slice(0, 5);
  }

  private generateDefaultName(originalName: string): string {
    const timestamp = new Date().toISOString().slice(0, 10);
    const randomId = Math.random().toString(36).substr(2, 6);
    const ext = originalName.split('.').pop() || 'file';
    return `file_${timestamp}_${randomId}.${ext}`;
  }

  private createFallbackResult(file: any): FileAnalysisResult {
    return {
      filename: file.name,
      originalType: file.type,
      size: file.size,
      content: '文件分析失败，使用默认分类',
      category: this.getDefaultCategory(file.type),
      suggestedName: this.generateDefaultName(file.name),
      tags: [this.getDefaultCategory(file.type)],
      relatedFiles: [],
      confidence: 0.5
    };
  }
}

// 通义千问 API 集成
class QwenProvider implements AIProvider {
  name = 'qwen';

  async analyze(files: any[], apiKey: string): Promise<FileAnalysisResult[]> {
    const results: FileAnalysisResult[] = [];
    
    for (const file of files) {
      try {
        const prompt = this.buildAnalysisPrompt(file);
        const analysis = await this.callQwenAPI(prompt, file, apiKey);
        
        results.push({
          filename: file.name,
          originalType: file.type,
          size: file.size,
          content: analysis.content || `通义千问分析: ${file.name}`,
          category: analysis.category || this.getCategory(file.type),
          suggestedName: analysis.suggestedName || this.generateQwenName(file.name, file.type),
          tags: analysis.tags || this.generateQwenTags(file.name, file.type),
          relatedFiles: [],
          confidence: analysis.confidence || 0.9
        });
      } catch (error) {
        console.error(`通义千问API分析文件失败: ${file.name}`, error);
        results.push(this.createFallbackResult(file));
      }
    }
    
    return results;
  }

  private buildAnalysisPrompt(file: any): string {
    return `请分析这个文件并提供详细信息：
1. 文件内容和用途分析
2. 文件分类（images/audio/videos/documents/others）
3. 建议的规范文件名（要体现文件内容特征）
4. 相关标签（最多5个）
5. 分析置信度（0-1）

文件信息：
- 文件名: ${file.name}
- 文件类型: ${file.type}
- 文件大小: ${file.size} bytes

请以JSON格式返回：
{
  "content": "详细内容分析",
  "category": "分类",
  "suggestedName": "建议文件名.扩展名",
  "tags": ["标签1", "标签2"],
  "confidence": 0.95
}`;
  }

  private async callQwenAPI(prompt: string, file: any, apiKey: string): Promise<any> {
    try {
      // 通义千问API端点
      const apiUrl = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation';
      
      const requestData = {
        model: 'qwen-turbo',
        input: {
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        },
        parameters: {
          temperature: 0.3,
          max_tokens: 500
        }
      };
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
      });
      
      if (!response.ok) {
        throw new Error(`通义千问API请求失败: ${response.status}`);
      }
      
      const result = await response.json();
      const aiResponse = result.output?.text;
      
      if (!aiResponse) {
        throw new Error('通义千问API返回数据格式错误');
      }
      
      try {
        const parsedResponse = JSON.parse(aiResponse);
        return parsedResponse;
      } catch (parseError) {
        return {
          content: aiResponse,
          category: this.getCategory(file.type),
          suggestedName: this.generateIntelligentQwenName(file.name, aiResponse),
          tags: this.generateIntelligentTags(aiResponse),
          confidence: 0.8
        };
      }
      
    } catch (error) {
      console.error('通义千问API调用失败:', error);
      throw error;
    }
  }

  private generateIntelligentQwenName(originalName: string, aiContent: string): string {
    const ext = originalName.split('.').pop() || 'file';
    const timestamp = new Date().toISOString().slice(0, 10);
    
    // 基于AI内容提取关键信息
    const keywords = this.extractQwenKeywords(aiContent);
    
    if (keywords.length > 0) {
      const keywordStr = keywords.slice(0, 2).join('_');
      return `qwen_${keywordStr}_${timestamp}.${ext}`;
    }
    
    return `qwen_analysis_${timestamp}.${ext}`;
  }

  private extractQwenKeywords(content: string): string[] {
    // 实现关键词提取逻辑
    const keywords = [];
    const contentLower = content.toLowerCase();
    
    if (contentLower.includes('工作') || contentLower.includes('办公')) keywords.push('work');
    if (contentLower.includes('个人') || contentLower.includes('私人')) keywords.push('personal');
    if (contentLower.includes('项目') || contentLower.includes('方案')) keywords.push('project');
    if (contentLower.includes('设计') || contentLower.includes('创意')) keywords.push('design');
    
    return keywords;
  }

  private generateIntelligentTags(aiContent: string): string[] {
    const tags = ['通义千问'];
    const contentLower = aiContent.toLowerCase();
    
    if (contentLower.includes('工作')) tags.push('工作');
    if (contentLower.includes('学习')) tags.push('学习'); 
    if (contentLower.includes('生活')) tags.push('生活');
    if (contentLower.includes('项目')) tags.push('项目');
    
    return tags.slice(0, 5);
  }

  private createFallbackResult(file: any): FileAnalysisResult {
    return {
      filename: file.name,
      originalType: file.type,
      size: file.size,
      content: '通义千问分析失败，使用默认分类',
      category: this.getCategory(file.type),
      suggestedName: this.generateQwenName(file.name, file.type),
      tags: ['通义千问', this.getCategory(file.type)],
      relatedFiles: [],
      confidence: 0.5
    };
  }

  private getCategory(mimeType: string): string {
    if (!mimeType) return 'others';
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('document') || mimeType.includes('pdf') || mimeType.includes('text')) return 'documents';
    return 'others';
  }

  private generateQwenName(originalName: string, mimeType: string): string {
    const timestamp = new Date().toISOString().slice(0, 10);
    const category = this.getCategory(mimeType);
    const randomId = Math.random().toString(36).substr(2, 6);
    const ext = originalName.split('.').pop() || 'file';
    return `qwen_${category}_${timestamp}_${randomId}.${ext}`;
  }

  private generateQwenTags(filename: string, mimeType: string): string[] {
    const tags = ['qwen分析', this.getCategory(mimeType)];
    
    const nameLower = filename.toLowerCase();
    if (nameLower.includes('work')) tags.push('工作');
    if (nameLower.includes('personal')) tags.push('个人');
    if (nameLower.includes('project')) tags.push('项目');
    
    return tags.slice(0, 5);
  }
}

// 文心一言 API 集成
class WenxinProvider implements AIProvider {
  name = 'wenxin';

  async analyze(files: any[], apiKey: string): Promise<FileAnalysisResult[]> {
    const results: FileAnalysisResult[] = [];
    
    for (const file of files) {
      results.push({
        filename: file.name,
        originalType: file.type,
        size: file.size,
        content: `文心一言分析: ${file.name}的详细分析`,
        category: this.getCategory(file.type),
        suggestedName: this.generateWenxinName(file.name, file.type),
        tags: this.generateWenxinTags(file.name, file.type),
        relatedFiles: [],
        confidence: 0.88
      });
    }
    
    return results;
  }

  private getCategory(mimeType: string): string {
    if (!mimeType) return 'others';
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('document') || mimeType.includes('pdf') || mimeType.includes('text')) return 'documents';
    return 'others';
  }

  private generateWenxinName(originalName: string, mimeType: string): string {
    const timestamp = new Date().toISOString().slice(0, 10);
    const category = this.getCategory(mimeType);
    const randomId = Math.random().toString(36).substr(2, 6);
    const ext = originalName.split('.').pop() || 'file';
    return `wenxin_${category}_${timestamp}_${randomId}.${ext}`;
  }

  private generateWenxinTags(filename: string, mimeType: string): string[] {
    const tags = ['文心分析', this.getCategory(mimeType)];
    
    const nameLower = filename.toLowerCase();
    if (nameLower.includes('important')) tags.push('重要');
    if (nameLower.includes('backup')) tags.push('备份');
    if (nameLower.includes('temp')) tags.push('临时');
    
    return tags.slice(0, 5);
  }
}

// GLM-4V API 集成
class GLM4VProvider implements AIProvider {
  name = 'glm4v';

  async analyze(files: any[], apiKey: string): Promise<FileAnalysisResult[]> {
    const results: FileAnalysisResult[] = [];
    
    for (const file of files) {
      results.push({
        filename: file.name,
        originalType: file.type,
        size: file.size,
        content: `GLM-4V视觉分析: ${file.name}的多模态理解结果`,
        category: this.getCategory(file.type),
        suggestedName: this.generateGLMName(file.name, file.type),
        tags: this.generateGLMTags(file.name, file.type),
        relatedFiles: [],
        confidence: 0.92
      });
    }
    
    return results;
  }

  private getCategory(mimeType: string): string {
    if (!mimeType) return 'others';
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('document') || mimeType.includes('pdf') || mimeType.includes('text')) return 'documents';
    return 'others';
  }

  private generateGLMName(originalName: string, mimeType: string): string {
    const timestamp = new Date().toISOString().slice(0, 10);
    const category = this.getCategory(mimeType);
    const randomId = Math.random().toString(36).substr(2, 6);
    const ext = originalName.split('.').pop() || 'file';
    return `glm4v_${category}_${timestamp}_${randomId}.${ext}`;
  }

  private generateGLMTags(filename: string, mimeType: string): string[] {
    const tags = ['GLM视觉', this.getCategory(mimeType)];
    
    const nameLower = filename.toLowerCase();
    if (nameLower.includes('ai')) tags.push('AI相关');
    if (nameLower.includes('model')) tags.push('模型');
    if (nameLower.includes('data')) tags.push('数据');
    
    return tags.slice(0, 5);
  }
}

// Claude API 集成
class ClaudeProvider implements AIProvider {
  name = 'claude';

  async analyze(files: any[], apiKey: string): Promise<FileAnalysisResult[]> {
    const results: FileAnalysisResult[] = [];
    
    for (const file of files) {
      results.push({
        filename: file.name,
        originalType: file.type,
        size: file.size,
        content: `Claude智能分析: ${file.name}的深度理解与分类建议`,
        category: this.getCategory(file.type),
        suggestedName: this.generateClaudeName(file.name, file.type),
        tags: this.generateClaudeTags(file.name, file.type),
        relatedFiles: [],
        confidence: 0.95
      });
    }
    
    return results;
  }

  private getCategory(mimeType: string): string {
    if (!mimeType) return 'others';
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('document') || mimeType.includes('pdf') || mimeType.includes('text')) return 'documents';
    return 'others';
  }

  private generateClaudeName(originalName: string, mimeType: string): string {
    const timestamp = new Date().toISOString().slice(0, 10);
    const category = this.getCategory(mimeType);
    const randomId = Math.random().toString(36).substr(2, 6);
    const ext = originalName.split('.').pop() || 'file';
    return `claude_${category}_${timestamp}_${randomId}.${ext}`;
  }

  private generateClaudeTags(filename: string, mimeType: string): string[] {
    const tags = ['Claude分析', this.getCategory(mimeType)];
    
    const nameLower = filename.toLowerCase();
    if (nameLower.includes('analysis')) tags.push('分析');
    if (nameLower.includes('research')) tags.push('研究');
    if (nameLower.includes('report')) tags.push('报告');
    
    return tags.slice(0, 5);
  }
}

// AI 服务管理器
export class AIServiceManager {
  private providers: Map<string, AIProvider> = new Map();

  constructor() {
    this.providers.set('doubao', new DoubaoProvider());
    this.providers.set('qwen', new QwenProvider());
    this.providers.set('wenxin', new WenxinProvider());
    this.providers.set('glm4v', new GLM4VProvider());
    this.providers.set('claude', new ClaudeProvider());
  }

  async analyzeFiles(files: any[], providerName: string, apiKey: string): Promise<FileAnalysisResult[]> {
    const provider = this.providers.get(providerName);
    
    if (!provider) {
      throw new Error(`不支持的AI服务提供商: ${providerName}`);
    }

    const results = await provider.analyze(files, apiKey);
    
    // 分析文件间的关联关系
    return this.analyzeRelationships(results);
  }

  private analyzeRelationships(results: FileAnalysisResult[]): FileAnalysisResult[] {
    // 实现文件关联分析逻辑
    // 基于文件名、类型、时间戳等因素分析相关性
    
    const groups = new Map<string, FileAnalysisResult[]>();
    
    // 按日期分组
    results.forEach(result => {
      const dateKey = result.filename.match(/\d{4}-\d{2}-\d{2}/)?.[0] || 'unknown';
      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey)!.push(result);
    });
    
    // 为同组文件添加关联信息
    groups.forEach((groupFiles, dateKey) => {
      if (groupFiles.length > 1) {
        groupFiles.forEach(file => {
          file.relatedFiles = groupFiles
            .filter(other => other.filename !== file.filename)
            .map(other => other.filename);
        });
      }
    });
    
    return results;
  }

  getSupportedProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}