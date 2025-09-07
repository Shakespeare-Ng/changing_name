// 豆包API测试脚本
// 使用您的API密钥: 059beb08-0008-4152-bd42-b9a08dafa0f0

const testDoubaoAPI = async () => {
  const apiKey = '059beb08-0008-4152-bd42-b9a08dafa0f0';
  const apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  
  const testPrompt = `请分析这个文件并提供以下信息：
1. 文件内容概要
2. 适合的分类类别（images/audio/videos/documents/others）
3. 建议的新文件名（要有意义且规范）
4. 相关标签（最多5个）
5. 分析置信度（0-1）

文件信息：
- 文件名: screenshot_wechat_chat.png
- 文件类型: image/png
- 文件大小: 459680 bytes

请以JSON格式返回结果：
{
  "content": "文件内容概要",
  "category": "分类",
  "suggestedName": "建议文件名",
  "tags": ["标签1", "标签2"],
  "confidence": 0.9
}`;

  const requestData = {
    model: 'doubao-seed-1.6-vision-250815', // 豆包视觉理解模型
    messages: [
      {
        role: 'system',
        content: '你是一个专业的文件分析助手，能够根据文件信息提供智能分析和命名建议。请以JSON格式返回分析结果。'
      },
      {
        role: 'user',
        content: testPrompt
      }
    ],
    temperature: 0.7,
    max_tokens: 1000,
    top_p: 0.9
  };

  try {
    console.log('开始测试豆包API...');
    console.log('API密钥:', apiKey);
    console.log('请求数据:', JSON.stringify(requestData, null, 2));
    
    const startTime = Date.now();
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestData)
    });
    
    const endTime = Date.now();
    const processingTime = endTime - startTime;
    
    console.log('HTTP状态:', response.status);
    console.log('处理时间:', processingTime + 'ms');
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API请求失败:', response.status, errorText);
      return;
    }
    
    const result = await response.json();
    console.log('API响应:', JSON.stringify(result, null, 2));
    
    if (result.choices && result.choices[0]) {
      const aiResponse = result.choices[0].message.content;
      console.log('AI分析结果:', aiResponse);
      
      try {
        const parsedResponse = JSON.parse(aiResponse);
        console.log('✅ 豆包API测试成功!');
        console.log('解析后的结果:', parsedResponse);
      } catch (parseError) {
        console.log('⚠️ JSON解析失败，但API调用成功');
        console.log('原始响应:', aiResponse);
      }
    }
    
  } catch (error) {
    console.error('❌ 豆包API测试失败:', error.message);
  }
};

// 如果在Node.js环境中运行
if (typeof window === 'undefined') {
  // 在Node.js中需要polyfill fetch
  const fetch = require('node-fetch');
  global.fetch = fetch;
  testDoubaoAPI();
}

// 导出供浏览器使用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = testDoubaoAPI;
}

console.log('豆包API测试脚本已加载');