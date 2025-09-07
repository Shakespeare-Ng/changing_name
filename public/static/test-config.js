// 测试配置 - 包含预设的API密钥用于演示
const TEST_CONFIG = {
    // 豆包API测试配置
    doubao: {
        apiKey: '059beb08-0008-4152-bd42-b9a08dafa0f0',
        model: 'doubao-seed-1.6-vision-250815',
        endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions'
    }
};

// 一键填入豆包测试配置
function useDoubaoTestConfig() {
    const providerSelect = document.getElementById('aiProvider');
    const apiKeyInput = document.getElementById('apiKey');
    
    if (providerSelect && apiKeyInput) {
        providerSelect.value = 'doubao';
        apiKeyInput.value = TEST_CONFIG.doubao.apiKey;
        
        // 显示豆包配置区域
        const doubaoConfig = document.getElementById('doubaoConfig');
        if (doubaoConfig) {
            doubaoConfig.classList.remove('hidden');
        }
        
        // 触发更新按钮状态
        if (window.fileOrganizer) {
            window.fileOrganizer.updateButtonStates();
        }
        
        // 显示提示
        if (window.fileOrganizer && window.fileOrganizer.showMessage) {
            window.fileOrganizer.showMessage('✅ 已填入您的豆包API密钥！请在上方配置推理端点ID，或直接测试连接查看详细说明。', 'info');
        }
        
        return true;
    }
    
    return false;
}

// 导出配置
if (typeof window !== 'undefined') {
    window.TEST_CONFIG = TEST_CONFIG;
    window.useDoubaoTestConfig = useDoubaoTestConfig;
}