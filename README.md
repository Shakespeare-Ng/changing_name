# AI文件整理工具

## 项目概述

**AI文件整理工具**是一个智能多模态文件管理系统，类似于Mac的Dropover但加入了强大的AI分析能力。该工具能够自动分析、分类和重命名各种格式的文件，帮助用户高效整理混乱的文件夹。

## 主要功能

### ✅ 已实现功能
1. **多模态文件上传**
   - 支持拖拽上传和点击选择
   - 兼容图片、音频、视频、文档、压缩包等多种格式
   - 文件大小和类型实时显示

2. **AI智能分析**
   - 集成豆包(Doubao)、通义千问、文心一言、GLM-4V、Claude等多种AI服务
   - 自动识别文件内容和上下文
   - 智能生成文件分类和标签

3. **智能文件分类**
   - 自动将文件分为：图片、音频、视频、文档、其他
   - 基于AI分析结果进行精准分类
   - 显示分析置信度

4. **智能重命名系统**
   - AI生成的有意义文件名
   - 多种重命名策略：智能重命名、序列化、时间戳
   - 保持文件扩展名完整性

5. **文件关联分析**
   - 识别相关文件并建立关联关系
   - 基于时间、内容、类型等因素分组
   - 显示文件间的相关性

6. **现代化Web界面**
   - 响应式设计，支持移动端
   - 实时进度显示
   - 美观的结果展示界面

### 🚧 开发中功能
1. **文件下载和批量处理**
   - 批量下载整理后的文件
   - 生成ZIP压缩包
   - 保持文件夹结构

### 📋 待实现功能
1. **文件预览功能**
2. **自定义重命名规则**
3. **历史记录和撤销功能**
4. **用户偏好设置**
5. **批量操作优化**

## 技术架构

### 后端技术栈
- **Hono Framework**: 轻量级Web框架，运行在Cloudflare Workers
- **TypeScript**: 类型安全的JavaScript超集
- **Cloudflare Workers**: 边缘计算平台，全球分布式部署

### 前端技术栈
- **原生JavaScript**: 无框架依赖，轻量快速
- **TailwindCSS**: 实用优先的CSS框架
- **Axios**: HTTP客户端库
- **FontAwesome**: 图标库

### AI服务集成
- **豆包 (Doubao)**: 字节跳动 - 中文处理能力强
- **通义千问**: 阿里云 - 文档分析能力出色
- **文心一言**: 百度 - 多模态理解完善
- **GLM-4V**: 智谱AI - 视觉理解能力强
- **Claude**: Anthropic - 逻辑推理能力优秀

## API接口文档

### 1. 文件上传
```
POST /api/upload
Content-Type: multipart/form-data

参数:
- files: File[] (支持多文件上传)

响应:
{
  "message": "文件上传成功",
  "files": [...],
  "sessionId": "时间戳ID"
}
```

### 2. AI文件分析
```
POST /api/analyze
Content-Type: application/json

参数:
{
  "files": [...],
  "aiProvider": "doubao|qwen|wenxin|glm4v|claude",
  "apiKey": "您的API密钥"
}

响应:
{
  "message": "文件分析完成",
  "result": {
    "images": [...],
    "audio": [...],
    "videos": [...],
    "documents": [...],
    "others": [...]
  }
}
```

### 3. 智能重命名
```
POST /api/rename
Content-Type: application/json

参数:
{
  "files": {...},
  "strategy": "intelligent|sequential|timestamp"
}

响应:
{
  "message": "文件重命名完成",
  "files": {...}
}
```

### 4. 文件下载
```
GET /api/download/:sessionId

响应: ZIP文件流或下载链接
```

## 使用指南

### 1. 配置AI服务
1. 选择您偏好的AI服务提供商
2. 输入对应的API密钥
3. 推荐使用豆包或通义千问获得更好的中文处理效果

### 2. 上传文件
1. 将文件拖拽到上传区域，或点击选择文件
2. 支持同时上传多个不同格式的文件
3. 可以查看已选择的文件列表并进行删除

### 3. AI分析
1. 确保已配置AI服务和API密钥
2. 点击"AI智能分析"按钮开始分析
3. 等待AI完成文件内容理解和分类

### 4. 查看结果
1. 分析完成后查看按类别分组的结果
2. 每个文件显示原名、建议名称、分析内容
3. 查看AI生成的标签和相关文件

### 5. 智能重命名
1. 点击"智能重命名"应用AI建议的文件名
2. 支持多种重命名策略选择
3. 预览重命名结果

### 6. 下载整理结果
1. 点击"下载结果"获取整理后的文件
2. 文件将按照新的分类和命名下载

## 部署信息

### 开发环境
- **本地开发URL**: https://3000-igof9fkk3mge2jql5nydw-6532622b.e2b.dev
- **开发状态**: ✅ 活跃
- **最后更新**: 2025-09-07

### 生产环境
- **平台**: Cloudflare Pages (待部署)
- **状态**: 🚧 准备中
- **特性**: 全球CDN分发、边缘计算、无服务器架构

## 项目结构

```
webapp/
├── src/
│   ├── index.tsx          # 主应用入口和API路由
│   └── services/
│       └── aiService.ts   # AI服务集成模块
├── public/
│   └── static/
│       └── app.js         # 前端JavaScript逻辑
├── dist/                  # 构建输出目录
├── ecosystem.config.cjs   # PM2进程管理配置
├── package.json           # 项目依赖和脚本
├── tsconfig.json          # TypeScript配置
├── vite.config.ts         # Vite构建配置
└── wrangler.jsonc         # Cloudflare Workers配置
```

## 开发指南

### 环境要求
- Node.js 18+
- npm 或 yarn
- Cloudflare账户 (生产部署)

### 本地开发
```bash
# 安装依赖
npm install

# 构建项目
npm run build

# 启动开发服务器
npm run dev:sandbox

# 查看服务状态
pm2 list
```

### 构建和部署
```bash
# 构建生产版本
npm run build

# 本地预览
npm run preview

# 部署到Cloudflare Pages
npm run deploy:prod
```

## 贡献指南

欢迎提交Issue和Pull Request来改进这个项目！

### 开发建议
1. 优化AI API调用效率
2. 增加更多文件格式支持
3. 改进用户界面和体验
4. 添加国际化支持
5. 优化移动端适配

## 许可证

MIT License

## 更新日志

### v1.0.0 (2025-09-07)
- ✅ 完成项目基础架构
- ✅ 实现多模态文件上传
- ✅ 集成5种主流AI服务
- ✅ 实现智能文件分析和分类
- ✅ 完成智能重命名系统
- ✅ 创建现代化Web界面
- 🚧 开发文件下载功能

---

**注意**: 使用本工具时请确保您有相应AI服务的有效API密钥。API密钥仅在当前会话中使用，不会被存储或泄露。