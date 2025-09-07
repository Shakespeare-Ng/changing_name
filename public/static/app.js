// AI文件整理工具 - 前端逻辑

class AIFileOrganizer {
    constructor() {
        this.files = [];
        this.analysisResult = null;
        this.sessionId = null;
        
        this.initializeEventListeners();
    }
    
    initializeEventListeners() {
        const dropArea = document.getElementById('dropArea');
        const fileInput = document.getElementById('fileInput');
        const analyzeBtn = document.getElementById('analyzeBtn');
        const renameBtn = document.getElementById('renameBtn');
        const downloadBtn = document.getElementById('downloadBtn');
        const testApiBtn = document.getElementById('testApiBtn');
        
        // 文件拖拽功能
        dropArea.addEventListener('click', () => fileInput.click());
        dropArea.addEventListener('dragover', this.handleDragOver.bind(this));
        dropArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
        dropArea.addEventListener('drop', this.handleDrop.bind(this));
        
        // 文件选择
        fileInput.addEventListener('change', this.handleFileSelect.bind(this));
        
        // 按钮点击事件
        analyzeBtn.addEventListener('click', this.analyzeFiles.bind(this));
        renameBtn.addEventListener('click', this.renameFiles.bind(this));
        downloadBtn.addEventListener('click', this.downloadFiles.bind(this));
        testApiBtn.addEventListener('click', this.testAIConnection.bind(this));
    }
    
    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('dropArea').classList.add('drag-over');
    }
    
    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('dropArea').classList.remove('drag-over');
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('dropArea').classList.remove('drag-over');
        
        const files = Array.from(e.dataTransfer.files);
        this.addFiles(files);
    }
    
    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.addFiles(files);
    }
    
    addFiles(newFiles) {
        this.files = [...this.files, ...newFiles];
        this.displayFiles();
        this.updateButtonStates();
    }
    
    displayFiles() {
        const fileList = document.getElementById('fileList');
        const fileItems = document.getElementById('fileItems');
        
        if (this.files.length === 0) {
            fileList.classList.add('hidden');
            return;
        }
        
        fileList.classList.remove('hidden');
        fileItems.innerHTML = '';
        
        this.files.forEach((file, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'flex items-center justify-between p-3 bg-gray-50 rounded-lg';
            
            const fileIcon = this.getFileIcon(file.type);
            const fileSize = this.formatFileSize(file.size);
            
            fileItem.innerHTML = `
                <div class="flex items-center space-x-3">
                    <i class="${fileIcon} file-icon text-gray-600"></i>
                    <div>
                        <p class="font-medium text-gray-800">${file.name}</p>
                        <p class="text-sm text-gray-500">${fileSize} • ${file.type || '未知类型'}</p>
                    </div>
                </div>
                <button onclick="fileOrganizer.removeFile(${index})" class="text-red-500 hover:text-red-700">
                    <i class="fas fa-times"></i>
                </button>
            `;
            
            fileItems.appendChild(fileItem);
        });
    }
    
    removeFile(index) {
        this.files.splice(index, 1);
        this.displayFiles();
        this.updateButtonStates();
    }
    
    getFileIcon(mimeType) {
        if (!mimeType) return 'fas fa-file';
        
        if (mimeType.startsWith('image/')) return 'fas fa-file-image';
        if (mimeType.startsWith('video/')) return 'fas fa-file-video';
        if (mimeType.startsWith('audio/')) return 'fas fa-file-audio';
        if (mimeType.includes('pdf')) return 'fas fa-file-pdf';
        if (mimeType.includes('word')) return 'fas fa-file-word';
        if (mimeType.includes('excel')) return 'fas fa-file-excel';
        if (mimeType.includes('powerpoint')) return 'fas fa-file-powerpoint';
        if (mimeType.includes('zip') || mimeType.includes('rar')) return 'fas fa-file-archive';
        if (mimeType.includes('text')) return 'fas fa-file-alt';
        
        return 'fas fa-file';
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    updateButtonStates() {
        const analyzeBtn = document.getElementById('analyzeBtn');
        const hasFiles = this.files.length > 0;
        const hasApiKey = document.getElementById('apiKey').value.trim() !== '';
        const hasProvider = document.getElementById('aiProvider').value !== '';
        
        analyzeBtn.disabled = !(hasFiles && hasApiKey && hasProvider);
    }
    
    async analyzeFiles() {
        const aiProvider = document.getElementById('aiProvider').value;
        const apiKey = document.getElementById('apiKey').value.trim();
        
        if (!aiProvider || !apiKey) {
            this.showMessage('请选择AI服务提供商并输入API密钥', 'error');
            return;
        }
        
        if (this.files.length === 0) {
            this.showMessage('请先上传文件', 'error');
            return;
        }
        
        this.showProgress('正在上传文件...', 10);
        
        try {
            // 首先上传文件
            const formData = new FormData();
            this.files.forEach(file => {
                formData.append('files', file);
            });
            
            const uploadResponse = await axios.post('/api/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            this.sessionId = uploadResponse.data.sessionId;
            this.showProgress('文件上传完成，开始AI分析...', 30);
            
            // 然后进行AI分析
            this.showProgress('正在调用AI API进行深度分析...', 50);
            console.log('发送AI分析请求:', { provider: aiProvider, fileCount: uploadResponse.data.files.length });
            
            // 记录开始时间，用于验证是否真正调用了API
            const startTime = Date.now();
            
            const analysisResponse = await axios.post('/api/analyze', {
                files: uploadResponse.data.files,
                aiProvider: aiProvider,
                apiKey: apiKey
            });
            
            // 记录结束时间
            const endTime = Date.now();
            const processingTime = endTime - startTime;
            
            console.log('AI分析完成，耗时:', processingTime + 'ms');
            
            // 如果处理时间过短（小于500ms），很可能没有真正调用API
            if (processingTime < 500) {
                this.showMessage(`⚠️ 处理时间过短(${processingTime}ms)，可能未真正调用AI API。请检查API配置。`, 'error');
            }
            
            console.log('AI分析响应:', analysisResponse.data);
            this.analysisResult = analysisResponse.data.result;
            this.showProgress('AI分析完成！', 100);
            
            // 显示分析结果
            this.displayAnalysisResult();
            
            // 启用重命名按钮
            document.getElementById('renameBtn').disabled = false;
            
            setTimeout(() => {
                this.hideProgress();
            }, 1500);
            
        } catch (error) {
            console.error('分析失败:', error);
            this.showMessage('分析失败: ' + (error.response?.data?.error || error.message), 'error');
            this.hideProgress();
        }
    }
    
    async renameFiles() {
        if (!this.analysisResult) {
            this.showMessage('请先进行AI分析', 'error');
            return;
        }
        
        this.showProgress('正在生成智能文件名...', 50);
        
        try {
            const response = await axios.post('/api/rename', {
                files: this.analysisResult,
                strategy: 'intelligent'
            });
            
            this.analysisResult = response.data.files;
            this.showProgress('重命名完成！', 100);
            
            // 更新显示结果
            this.displayAnalysisResult();
            
            // 启用下载按钮
            document.getElementById('downloadBtn').disabled = false;
            
            setTimeout(() => {
                this.hideProgress();
            }, 1500);
            
        } catch (error) {
            console.error('重命名失败:', error);
            this.showMessage('重命名失败: ' + (error.response?.data?.error || error.message), 'error');
            this.hideProgress();
        }
    }
    
    async downloadFiles() {
        if (!this.sessionId) {
            this.showMessage('没有可下载的文件', 'error');
            return;
        }
        
        try {
            // 这里实现文件下载逻辑
            this.showMessage('下载功能开发中，敬请期待！', 'info');
        } catch (error) {
            console.error('下载失败:', error);
            this.showMessage('下载失败: ' + (error.response?.data?.error || error.message), 'error');
        }
    }

    async testAIConnection() {
        const aiProvider = document.getElementById('aiProvider').value;
        const apiKey = document.getElementById('apiKey').value.trim();
        
        if (!aiProvider || !apiKey) {
            this.showMessage('请先选择AI服务提供商并输入API密钥', 'error');
            return;
        }
        
        // 如果是豆包，检查并设置端点ID
        if (aiProvider === 'doubao') {
            const doubaoEndpoint = document.getElementById('doubaoEndpoint');
            if (doubaoEndpoint && doubaoEndpoint.value.trim()) {
                window.doubaoEndpoint = doubaoEndpoint.value.trim();
                console.log('使用豆包端点ID:', window.doubaoEndpoint);
            } else {
                this.showMessage('⚠️ 豆包API需要推理端点ID。将使用默认配置尝试连接，可能会失败。', 'error');
            }
        }
        
        const testBtn = document.getElementById('testApiBtn');
        testBtn.disabled = true;
        testBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>测试中...';
        
        try {
            console.log(`开始测试${aiProvider} API连接...`);
            
            const response = await axios.post('/api/test-ai', {
                aiProvider: aiProvider,
                apiKey: apiKey
            });
            
            const result = response.data;
            console.log('AI API测试结果:', result);
            
            if (result.success) {
                const message = `✅ ${aiProvider} API连接成功！\n处理时间: ${result.processingTime}ms\n${result.isRealAPI ? '✅ 检测到真实API调用' : '⚠️ 处理时间较短，可能是模拟响应'}`;
                this.showMessage(message, 'success');
                
                // 在控制台显示测试结果
                console.log('AI分析测试结果:', result.testResult);
            } else {
                this.showMessage(`❌ ${aiProvider} API连接失败: ${result.error}\n${result.suggestion || ''}`, 'error');
            }
            
        } catch (error) {
            console.error('API测试失败:', error);
            const errorMsg = error.response?.data?.error || error.message;
            this.showMessage(`❌ API测试失败: ${errorMsg}`, 'error');
        } finally {
            testBtn.disabled = false;
            testBtn.innerHTML = '<i class="fas fa-flask mr-1"></i>测试API连接';
        }
    }
    
    displayAnalysisResult() {
        const resultArea = document.getElementById('resultArea');
        const resultContent = document.getElementById('resultContent');
        
        if (!this.analysisResult) {
            resultArea.classList.add('hidden');
            return;
        }
        
        resultArea.classList.remove('hidden');
        
        let html = '';
        
        // 按类别显示结果
        Object.keys(this.analysisResult).forEach(category => {
            const files = this.analysisResult[category];
            
            html += `
                <div class="mb-6">
                    <h4 class="text-lg font-semibold mb-3 flex items-center">
                        <i class="fas fa-folder text-blue-600 mr-2"></i>
                        ${this.getCategoryName(category)} (${files.length}个文件)
                    </h4>
                    <div class="space-y-3">
            `;
            
            files.forEach(file => {
                const fileIcon = this.getFileIcon(file.originalType);
                
                html += `
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <div class="flex items-start justify-between">
                            <div class="flex items-start space-x-3">
                                <i class="${fileIcon} text-2xl text-gray-600"></i>
                                <div class="flex-1">
                                    <div class="mb-2">
                                        <p class="font-medium text-gray-800">原文件名: ${file.filename}</p>
                                        ${file.suggestedName ? `<p class="text-green-600 font-medium">建议名称: ${file.suggestedName}</p>` : ''}
                                        ${file.newName && file.newName !== file.suggestedName ? `<p class="text-blue-600 font-medium">新文件名: ${file.newName}</p>` : ''}
                                    </div>
                                    <div class="text-sm text-gray-600">
                                        <p>文件大小: ${this.formatFileSize(file.size)}</p>
                                        <p>文件类型: ${file.originalType || '未知'}</p>
                                        ${file.content ? `<p class="mt-2">内容分析: ${file.content}</p>` : ''}
                                        ${file.tags && file.tags.length > 0 ? `
                                            <div class="mt-2">
                                                <span class="text-xs">标签: </span>
                                                ${file.tags.map(tag => `<span class="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1">${tag}</span>`).join('')}
                                            </div>
                                        ` : ''}
                                        ${file.confidence ? `
                                            <div class="mt-2">
                                                <span class="text-xs">分析置信度: </span>
                                                <span class="inline-block px-2 py-1 rounded text-xs ${
                                                    file.confidence > 0.8 ? 'bg-green-100 text-green-800' :
                                                    file.confidence > 0.6 ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-red-100 text-red-800'
                                                }">${Math.round(file.confidence * 100)}%</span>
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        });
        
        resultContent.innerHTML = html;
    }
    
    getCategoryName(category) {
        const categoryNames = {
            'images': '图片文件',
            'audio': '音频文件',
            'videos': '视频文件',
            'documents': '文档文件',
            'others': '其他文件'
        };
        
        return categoryNames[category] || category;
    }
    
    showProgress(text, percentage) {
        const progressArea = document.getElementById('progressArea');
        const progressBar = document.getElementById('progressBar');
        const progressText = document.getElementById('progressText');
        
        progressArea.classList.remove('hidden');
        progressBar.style.width = percentage + '%';
        progressText.textContent = text;
    }
    
    hideProgress() {
        const progressArea = document.getElementById('progressArea');
        progressArea.classList.add('hidden');
    }
    
    showMessage(message, type = 'info') {
        // 创建消息提示
        const messageDiv = document.createElement('div');
        messageDiv.className = `fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 ${
            type === 'error' ? 'bg-red-500 text-white' : 
            type === 'success' ? 'bg-green-500 text-white' : 
            'bg-blue-500 text-white'
        }`;
        messageDiv.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-${type === 'error' ? 'exclamation-triangle' : type === 'success' ? 'check' : 'info-circle'} mr-2"></i>
                ${message}
            </div>
        `;
        
        document.body.appendChild(messageDiv);
        
        // 3秒后自动消失
        setTimeout(() => {
            document.body.removeChild(messageDiv);
        }, 3000);
    }
}

// 初始化应用
const fileOrganizer = new AIFileOrganizer();

// 监听AI设置变化
document.getElementById('aiProvider').addEventListener('change', (e) => {
    fileOrganizer.updateButtonStates();
    
    // 显示/隐藏豆包特殊配置
    const doubaoConfig = document.getElementById('doubaoConfig');
    if (e.target.value === 'doubao') {
        doubaoConfig.classList.remove('hidden');
    } else {
        doubaoConfig.classList.add('hidden');
    }
});

document.getElementById('apiKey').addEventListener('input', () => {
    fileOrganizer.updateButtonStates();
});

// 显示使用提示
document.addEventListener('DOMContentLoaded', () => {
    fileOrganizer.showMessage('欢迎使用AI文件整理工具！请先配置AI服务和API密钥，然后上传需要整理的文件。', 'info');
});