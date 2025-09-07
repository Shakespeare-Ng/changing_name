import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// 启用CORS
app.use('/api/*', cors())

// 静态文件服务
app.use('/static/*', serveStatic({ root: './public' }))

// 文件上传API
app.post('/api/upload', async (c) => {
  try {
    const formData = await c.req.formData()
    const files = formData.getAll('files') as File[]
    
    if (!files || files.length === 0) {
      return c.json({ error: '请选择要上传的文件' }, 400)
    }

    // 处理上传的文件
    const fileInfos = []
    for (const file of files) {
      const buffer = await file.arrayBuffer()
      const fileInfo = {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
        // 将文件内容转换为base64存储（实际项目中应该存储到R2或其他存储服务）
        content: Buffer.from(buffer).toString('base64')
      }
      fileInfos.push(fileInfo)
    }

    return c.json({
      message: '文件上传成功',
      files: fileInfos.map(f => ({
        name: f.name,
        size: f.size,
        type: f.type,
        lastModified: f.lastModified
      })),
      sessionId: Date.now().toString() // 简单的会话ID
    })
  } catch (error) {
    return c.json({ error: '文件上传失败: ' + error.message }, 500)
  }
})

// AI文件分析API
app.post('/api/analyze', async (c) => {
  try {
    const { files, aiProvider, apiKey } = await c.req.json()
    
    if (!files || files.length === 0) {
      return c.json({ error: '没有文件需要分析' }, 400)
    }

    if (!aiProvider || !apiKey) {
      return c.json({ error: '请提供AI服务提供商和API密钥' }, 400)
    }

    // 这里集成各种AI API进行文件分析
    // 支持豆包、通义千问、文心一言等
    const analysisResult = await analyzeFiles(files, aiProvider, apiKey)
    
    return c.json({
      message: '文件分析完成',
      result: analysisResult
    })
  } catch (error) {
    return c.json({ error: '文件分析失败: ' + error.message }, 500)
  }
})

// 文件重命名API
app.post('/api/rename', async (c) => {
  try {
    const { files, strategy } = await c.req.json()
    
    const renamedFiles = await renameFiles(files, strategy)
    
    return c.json({
      message: '文件重命名完成',
      files: renamedFiles
    })
  } catch (error) {
    return c.json({ error: '文件重命名失败: ' + error.message }, 500)
  }
})

// 文件下载API
app.get('/api/download/:sessionId', async (c) => {
  try {
    const sessionId = c.req.param('sessionId')
    // 这里应该从存储中获取处理后的文件
    // 实际实现中需要使用R2等服务
    
    return c.json({ message: '文件下载功能开发中' })
  } catch (error) {
    return c.json({ error: '文件下载失败: ' + error.message }, 500)
  }
})

// AI API测试端点
app.post('/api/test-ai', async (c) => {
  try {
    const { aiProvider, apiKey } = await c.req.json()
    
    if (!aiProvider || !apiKey) {
      return c.json({ error: '请提供AI服务提供商和API密钥' }, 400)
    }

    // 创建测试文件
    const testFile = {
      name: 'test_screenshot.png',
      type: 'image/png',
      size: 1024000
    }

    const { AIServiceManager } = await import('./services/aiService')
    const aiManager = new AIServiceManager()
    
    console.log(`测试${aiProvider} API连接...`)
    const startTime = Date.now()
    
    try {
      const results = await aiManager.analyzeFiles([testFile], aiProvider, apiKey)
      const endTime = Date.now()
      const processingTime = endTime - startTime
      
      return c.json({
        success: true,
        message: `${aiProvider} API测试成功`,
        processingTime: processingTime,
        testResult: results[0],
        isRealAPI: processingTime > 500 // 如果处理时间大于500ms，很可能是真实API调用
      })
    } catch (apiError) {
      const endTime = Date.now()
      const processingTime = endTime - startTime
      
      return c.json({
        success: false,
        message: `${aiProvider} API测试失败`,
        error: apiError.message,
        processingTime: processingTime,
        suggestion: '请检查API密钥是否正确，或者API服务是否可用'
      }, 400)
    }
  } catch (error) {
    return c.json({ error: 'AI API测试失败: ' + error.message }, 500)
  }
})

// 主页
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AI文件整理工具 - 智能多模态文件分析与组织</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <style>
          .drag-area {
            transition: all 0.3s ease;
          }
          .drag-area.drag-over {
            background-color: #e0f2fe;
            border-color: #0288d1;
            transform: scale(1.02);
          }
          .file-icon {
            font-size: 2rem;
          }
          .progress-bar {
            transition: width 0.3s ease;
          }
        </style>
    </head>
    <body class="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
        <div class="container mx-auto px-4 py-8">
            <!-- 头部 -->
            <header class="text-center mb-8">
                <div class="flex items-center justify-center mb-4">
                    <i class="fas fa-robot text-4xl text-blue-600 mr-3"></i>
                    <h1 class="text-4xl font-bold text-gray-800">AI文件整理工具</h1>
                </div>
                <p class="text-gray-600 text-lg max-w-2xl mx-auto">
                    智能分析多种格式文件，自动分类重命名，让您的文件井井有条
                </p>
                <div class="mt-4 flex justify-center space-x-4">
                    <span class="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                        <i class="fas fa-file-image mr-1"></i>图片
                    </span>
                    <span class="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                        <i class="fas fa-file-audio mr-1"></i>音频
                    </span>
                    <span class="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                        <i class="fas fa-file-video mr-1"></i>视频
                    </span>
                    <span class="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">
                        <i class="fas fa-file-pdf mr-1"></i>文档
                    </span>
                    <span class="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
                        <i class="fas fa-file-archive mr-1"></i>压缩包
                    </span>
                </div>
            </header>

            <!-- AI设置区域 -->
            <div class="bg-white rounded-lg shadow-lg p-6 mb-8">
                <h3 class="text-xl font-semibold mb-4 flex items-center">
                    <i class="fas fa-brain text-purple-600 mr-2"></i>
                    AI模型设置
                </h3>
                <div class="grid grid-cols-1 gap-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">选择AI服务</label>
                            <select id="aiProvider" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                                <option value="">请选择AI服务提供商</option>
                                <option value="doubao">豆包 (Doubao) - 字节跳动 ⚠️ 需要推理端点</option>
                                <option value="qwen">通义千问 - 阿里云 🌟 推荐</option>
                                <option value="wenxin">文心一言 - 百度</option>
                                <option value="glm4v">GLM-4V - 智谱AI</option>
                                <option value="claude">Claude - Anthropic</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">API密钥</label>
                            <input 
                                type="password" 
                                id="apiKey" 
                                placeholder="输入您的API密钥"
                                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                        </div>
                    </div>
                    
                    <!-- 豆包特殊配置区域 -->
                    <div id="doubaoConfig" class="hidden">
                        <div class="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div class="flex items-start">
                                <i class="fas fa-exclamation-triangle text-yellow-600 mt-1 mr-2"></i>
                                <div class="flex-1">
                                    <h4 class="font-semibold text-yellow-800 mb-2">豆包API需要额外配置</h4>
                                    <p class="text-sm text-yellow-700 mb-3">
                                        豆包API需要在火山引擎控制台创建推理端点才能使用。您已有API密钥，但还需要：
                                    </p>
                                    <ol class="text-sm text-yellow-700 list-decimal list-inside space-y-1 mb-3">
                                        <li>访问 <a href="https://console.volcengine.com/ark/region:ark+cn-beijing/endpoint" target="_blank" class="underline">火山引擎控制台</a></li>
                                        <li>创建推理端点，选择 Doubao-Seed-1.6-vision 模型</li>
                                        <li>获取推理端点ID (格式: ep-xxxxxx-xxxxx)</li>
                                        <li>在下方输入端点ID</li>
                                    </ol>
                                    <div class="mt-3">
                                        <label class="block text-sm font-medium text-yellow-800 mb-2">推理端点ID (可选)</label>
                                        <input 
                                            type="text" 
                                            id="doubaoEndpoint" 
                                            placeholder="ep-20241205xxxxxx-xxxxx"
                                            class="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 bg-white"
                                        >
                                        <p class="text-xs text-yellow-600 mt-1">如果没有端点ID，系统将使用默认配置（可能无法正常工作）</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="mt-4 space-y-3">
                    <div class="p-3 bg-blue-50 rounded-lg">
                        <p class="text-sm text-blue-700">
                            <i class="fas fa-info-circle mr-1"></i>
                            API密钥仅用于此次会话，不会被存储。建议使用豆包或通义千问获得更好的中文处理效果。
                        </p>
                    </div>
                    <div class="flex justify-between items-center">
                        <button 
                            onclick="useDoubaoTestConfig()" 
                            class="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                        >
                            <i class="fas fa-magic mr-1"></i>
                            使用豆包测试配置
                        </button>
                        <button 
                            id="testApiBtn" 
                            class="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                            <i class="fas fa-flask mr-1"></i>
                            测试API连接
                        </button>
                    </div>
                </div>
            </div>

            <!-- 文件上传区域 -->
            <div class="bg-white rounded-lg shadow-lg p-6 mb-8">
                <h3 class="text-xl font-semibold mb-4 flex items-center">
                    <i class="fas fa-cloud-upload-alt text-blue-600 mr-2"></i>
                    上传文件
                </h3>
                
                <div id="dropArea" class="drag-area border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50">
                    <div class="mb-4">
                        <i class="fas fa-cloud-upload-alt text-6xl text-gray-400"></i>
                    </div>
                    <p class="text-lg text-gray-600 mb-2">拖拽文件到这里，或点击选择文件</p>
                    <p class="text-sm text-gray-500">支持图片、音频、视频、文档、压缩包等多种格式</p>
                    <input type="file" id="fileInput" multiple class="hidden">
                </div>

                <div id="fileList" class="mt-6 hidden">
                    <h4 class="font-medium text-gray-700 mb-3">已选择的文件:</h4>
                    <div id="fileItems" class="space-y-2"></div>
                </div>
            </div>

            <!-- 操作按钮区域 -->
            <div class="bg-white rounded-lg shadow-lg p-6 mb-8">
                <div class="flex flex-col sm:flex-row gap-4">
                    <button id="analyzeBtn" class="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors">
                        <i class="fas fa-magic mr-2"></i>
                        AI智能分析
                    </button>
                    <button id="renameBtn" class="flex-1 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors" disabled>
                        <i class="fas fa-edit mr-2"></i>
                        智能重命名
                    </button>
                    <button id="downloadBtn" class="flex-1 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors" disabled>
                        <i class="fas fa-download mr-2"></i>
                        下载结果
                    </button>
                </div>
            </div>

            <!-- 处理进度 -->
            <div id="progressArea" class="bg-white rounded-lg shadow-lg p-6 mb-8 hidden">
                <h3 class="text-lg font-semibold mb-4">处理进度</h3>
                <div class="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div id="progressBar" class="bg-blue-600 h-2 rounded-full progress-bar" style="width: 0%"></div>
                </div>
                <p id="progressText" class="text-sm text-gray-600">准备开始...</p>
            </div>

            <!-- 结果展示区域 -->
            <div id="resultArea" class="bg-white rounded-lg shadow-lg p-6 hidden">
                <h3 class="text-xl font-semibold mb-4 flex items-center">
                    <i class="fas fa-list-alt text-green-600 mr-2"></i>
                    分析结果
                </h3>
                <div id="resultContent"></div>
            </div>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script src="/static/test-config.js"></script>
        <script src="/static/app.js"></script>
    </body>
    </html>
  `)
})

// 辅助函数：分析文件
async function analyzeFiles(files: any[], aiProvider: string, apiKey: string) {
  // 动态导入AI服务 (注意：这在Cloudflare Workers中可能需要特殊处理)
  const { AIServiceManager } = await import('./services/aiService')
  
  const aiManager = new AIServiceManager()
  
  try {
    // 使用选定的AI服务分析文件
    const analysisResults = await aiManager.analyzeFiles(files, aiProvider, apiKey)
    
    // 按类别分组结果
    const groupedResults = groupRelatedFiles(analysisResults)
    
    return groupedResults
  } catch (error) {
    console.error('AI分析失败:', error)
    
    // 降级到基础分析
    const fallbackResults = []
    
    for (const file of files) {
      let analysis = {
        filename: file.name,
        originalType: file.type,
        size: file.size,
        content: '使用基础分析（AI服务不可用）',
        category: '',
        suggestedName: '',
        tags: ['基础分析'],
        relatedFiles: [],
        confidence: 0.5
      }
      
      // 根据文件类型进行基础分析
      if (file.type.startsWith('image/')) {
        analysis.category = 'images'
        analysis.suggestedName = generateImageName(file.name)
      } else if (file.type.startsWith('audio/')) {
        analysis.category = 'audio'
        analysis.suggestedName = generateAudioName(file.name)
      } else if (file.type.startsWith('video/')) {
        analysis.category = 'videos'
        analysis.suggestedName = generateVideoName(file.name)
      } else if (file.type.includes('document') || file.type.includes('pdf') || file.type.includes('text')) {
        analysis.category = 'documents'
        analysis.suggestedName = generateDocumentName(file.name)
      } else {
        analysis.category = 'others'
        analysis.suggestedName = generateGeneralName(file.name)
      }
      
      fallbackResults.push(analysis)
    }
    
    return groupRelatedFiles(fallbackResults)
  }
}

// 辅助函数：重命名文件
async function renameFiles(files: any[], strategy: string) {
  // 实现智能重命名逻辑
  const renamedFiles = applyIntelligentRenaming(files, strategy)
  
  // 重新按类别分组
  const groupedResults: any = {}
  
  renamedFiles.forEach(file => {
    if (!groupedResults[file.category]) {
      groupedResults[file.category] = []
    }
    groupedResults[file.category].push(file)
  })
  
  return groupedResults
}

// 生成各种类型文件的建议名称
function generateImageName(originalName: string): string {
  const timestamp = new Date().toISOString().slice(0, 10)
  return `image_${timestamp}_${Math.random().toString(36).substr(2, 6)}.jpg`
}

function generateAudioName(originalName: string): string {
  const timestamp = new Date().toISOString().slice(0, 10)
  return `audio_${timestamp}_${Math.random().toString(36).substr(2, 6)}.mp3`
}

function generateVideoName(originalName: string): string {
  const timestamp = new Date().toISOString().slice(0, 10)
  return `video_${timestamp}_${Math.random().toString(36).substr(2, 6)}.mp4`
}

function generateDocumentName(originalName: string): string {
  const timestamp = new Date().toISOString().slice(0, 10)
  return `document_${timestamp}_${Math.random().toString(36).substr(2, 6)}.pdf`
}

function generateGeneralName(originalName: string): string {
  const timestamp = new Date().toISOString().slice(0, 10)
  const ext = originalName.split('.').pop()
  return `file_${timestamp}_${Math.random().toString(36).substr(2, 6)}.${ext}`
}

// 分组相关文件
function groupRelatedFiles(files: any[]) {
  // 实现文件关联分析逻辑
  // 这里可以基于文件名、内容、时间戳等进行分组
  
  const groups: any = {}
  
  files.forEach(file => {
    if (!groups[file.category]) {
      groups[file.category] = []
    }
    groups[file.category].push(file)
  })
  
  return groups
}

// 智能重命名策略
function applyIntelligentRenaming(files: any[], strategy: string = 'intelligent') {
  const renamedFiles = []
  
  // 按类别处理文件
  Object.keys(files).forEach(category => {
    const categoryFiles = files[category]
    
    categoryFiles.forEach((file: any, index: number) => {
      let newName = file.suggestedName
      
      // 应用不同的重命名策略
      switch (strategy) {
        case 'intelligent':
          // 智能重命名：保持AI建议的名称
          newName = file.suggestedName
          break
        case 'sequential':
          // 序列化重命名：添加序号
          const ext = file.filename.split('.').pop()
          newName = `${category}_${String(index + 1).padStart(3, '0')}.${ext}`
          break
        case 'timestamp':
          // 时间戳重命名
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
          const fileExt = file.filename.split('.').pop()
          newName = `${timestamp}_${file.filename.split('.')[0]}.${fileExt}`
          break
        default:
          newName = file.suggestedName
      }
      
      renamedFiles.push({
        ...file,
        newName: newName,
        renameStrategy: strategy
      })
    })
  })
  
  return renamedFiles
}

export default app
