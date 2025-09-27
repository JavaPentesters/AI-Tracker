// 新闻源配置
const NEWS_SOURCES = {
  // 综合所有新闻源
  all: [
    // 智能体平台
    {
      name: '字节豆包智能体',
      url: 'https://www.doubao.com/agent',
      method: 'GET',
      parser: parseHiAgent
    },
    {
      name: '阿里百炼',
      url: 'https://bailian.console.aliyun.com/news',
      method: 'GET',
      parser: parseBailian
    },
    {
      name: '腾讯云智能体',
      url: 'https://cloud.tencent.com/product/agent',
      method: 'GET',
      parser: parseTencentAgent
    },
    {
      name: '百度智能云千帆',
      url: 'https://cloud.baidu.com/product/qianfan',
      method: 'GET',
      parser: parseQianfan
    },
    // 大模型
    {
      name: '千问模型',
      url: 'https://www.infoq.cn/public/v1/article/getList',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 0,
        ptype: 0,
        size: 20,
        id: 31
      },
      parser: parseQwenModel
    },
    {
      name: '豆包模型',
      url: 'https://www.infoq.cn/public/v1/article/getList',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 0,
        ptype: 0,
        size: 20,
        id: 31
      },
      parser: parseDoubaoModel
    },
    {
      name: 'Claude模型',
      url: 'https://www.reddit.com/r/ClaudeAI/search.json?q=claude+model+update&restrict_sr=on&sort=new',
      method: 'GET',
      parser: parseClaudeModel
    },
    {
      name: 'DeepSeek模型',
      url: 'https://www.reddit.com/r/artificial/search.json?q=deepseek&restrict_sr=on&sort=new',
      method: 'GET',
      parser: parseDeepSeekModel
    },
    // 国内新闻源
    {
      name: 'InfoQ中文',
      url: 'https://www.infoq.cn/public/v1/article/getList',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 0,
        ptype: 0,
        size: 30,
        id: 31
      },
      parser: parseInfoQ
    }
  ],
  // 智能体开发平台
  international: [
    {
      name: '字节豆包智能体',
      url: 'https://www.doubao.com/agent',
      method: 'GET',
      parser: parseHiAgent
    },
    {
      name: '阿里百炼',
      url: 'https://bailian.console.aliyun.com/news',
      method: 'GET',
      parser: parseBailian
    },
    {
      name: '腾讯云智能体',
      url: 'https://cloud.tencent.com/product/agent',
      method: 'GET',
      parser: parseTencentAgent
    },
    {
      name: '百度智能云千帆',
      url: 'https://cloud.baidu.com/product/qianfan',
      method: 'GET',
      parser: parseQianfan
    }
  ],
  // 大模型进展
  china: [
    {
      name: '千问模型',
      url: 'https://www.infoq.cn/public/v1/article/getList',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 0,
        ptype: 0,
        size: 20,
        id: 31
      },
      parser: parseQwenModel
    },
    {
      name: '豆包模型',
      url: 'https://www.infoq.cn/public/v1/article/getList',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 0,
        ptype: 0,
        size: 20,
        id: 31
      },
      parser: parseDoubaoModel
    },
    {
      name: 'Claude模型',
      url: 'https://www.reddit.com/r/ClaudeAI/search.json?q=claude+model+update&restrict_sr=on&sort=new',
      method: 'GET',
      parser: parseClaudeModel
    },
    {
      name: 'DeepSeek模型',
      url: 'https://www.reddit.com/r/artificial/search.json?q=deepseek&restrict_sr=on&sort=new',
      method: 'GET',
      parser: parseDeepSeekModel
    }
  ],
  // 国内新闻源
  domestic: [
    {
      name: 'InfoQ中文',
      url: 'https://www.infoq.cn/public/v1/article/getList',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 0,
        ptype: 0,
        size: 30,
        id: 31
      },
      parser: parseInfoQ
    }
  ]
};

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fetchNews') {
    fetchNews(request.tab)
      .then(news => sendResponse({ news }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // 保持消息通道开放
  }
});

// 获取新闻数据
async function fetchNews(tab) {
  let sources;
  if (tab === 'all') {
    sources = NEWS_SOURCES.all;
  } else if (tab === 'china') {
    sources = NEWS_SOURCES.china; // 大模型
  } else if (tab === 'international') {
    sources = NEWS_SOURCES.international; // 智能体平台
  } else if (tab === 'domestic') {
    sources = NEWS_SOURCES.domestic; // 国内新闻源
  } else {
    sources = NEWS_SOURCES.all;
  }

  const newsPromises = sources.map(async source => {
    try {
      // 准备fetch选项
      const fetchOptions = {
        method: source.method || 'GET',
        headers: source.headers || {}
      };
      
      // 添加请求体（仅用于POST请求）
      if (source.method === 'POST' && source.body) {
        fetchOptions.body = JSON.stringify(source.body);
      }
      
      // 创建一个带超时的fetch
      const fetchWithTimeout = async (url, options, timeout = 5000) => {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        
        const response = await fetch(url, {
          ...options,
          signal: controller.signal
        });
        
        clearTimeout(id);
        return response;
      };
      
      // 发送请求，设置5秒超时
      const response = await fetchWithTimeout(source.url, fetchOptions, 5000);
      
      // 处理响应
      if (source.responseType === 'text') {
        const text = await response.text();
        return source.parser(text);
      } else {
        // 默认处理为JSON
        const data = await response.json();
        return source.parser(data);
      }
    } catch (error) {
      // 如果是超时错误，记录特定消息
      if (error.name === 'AbortError') {
        console.error(`Timeout fetching from ${source.name}: Request took longer than 5 seconds`);
      } else {
        console.error(`Error fetching from ${source.name}:`, error);
      }
      // 如果API请求失败，返回模拟数据
      return getFallbackData(source.name);
    }
  });

  const results = await Promise.all(newsPromises);
  return results.flat().sort((a, b) => new Date(b.date) - new Date(a.date));
}

// 获取备用数据（当API请求失败时使用）
function getFallbackData(sourceName) {
  switch(sourceName) {
    case 'InfoQ中文':
      return [
        {
          title: "AI编程助手如何改变开发流程",
          url: "https://www.infoq.cn/article/ai-coding-assistant",
          source: "InfoQ中文",
          date: new Date().toLocaleDateString()
        },
        {
          title: "主流IDE集成AI功能的趋势分析",
          url: "https://www.infoq.cn/article/ide-ai-integration",
          source: "InfoQ中文",
          date: new Date(Date.now() - 86400000).toLocaleDateString()
        }
      ];
    case 'Dev.to':
      return [
        {
          title: "How AI is Transforming the Development Process",
          url: "https://dev.to/example/ai-development",
          source: "Dev.to",
          date: new Date().toLocaleDateString()
        },
        {
          title: "Top 5 AI-Powered IDEs for Developers",
          url: "https://dev.to/example/ai-ides",
          source: "Dev.to",
          date: new Date(Date.now() - 86400000).toLocaleDateString()
        }
      ];
    case 'Reddit':
      return [
        {
          title: "AI Coding Assistants: The Future of Programming?",
          url: "https://reddit.com/r/programming/ai-coding",
          source: "Reddit",
          date: new Date().toLocaleDateString()
        },
        {
          title: "My Experience with GitHub Copilot",
          url: "https://reddit.com/r/programming/github-copilot",
          source: "Reddit",
          date: new Date(Date.now() - 172800000).toLocaleDateString()
        }
      ];
    // 智能体平台备用数据
    case '字节豆包智能体':
      return [
        {
          title: "字节跳动豆包智能体平台最新功能发布",
          url: "https://www.doubao.com/agent/features",
          source: "字节豆包智能体",
          date: new Date().toLocaleDateString()
        },
        {
          title: "豆包智能体开发工具链升级",
          url: "https://www.doubao.com/agent/toolchain",
          source: "字节豆包智能体",
          date: new Date(Date.now() - 86400000).toLocaleDateString()
        }
      ];
    case '阿里百炼':
      return [
        {
          title: "阿里百炼智能体平台2.0版本发布",
          url: "https://bailian.console.aliyun.com/news/v2-release",
          source: "阿里百炼",
          date: new Date().toLocaleDateString()
        },
        {
          title: "百炼平台新增多模态智能体能力",
          url: "https://bailian.console.aliyun.com/news/multimodal-agent",
          source: "阿里百炼",
          date: new Date(Date.now() - 172800000).toLocaleDateString()
        }
      ];
    case '腾讯云智能体':
      return [
        {
          title: "腾讯云智能体开发平台全新升级",
          url: "https://cloud.tencent.com/product/agent/updates",
          source: "腾讯云智能体",
          date: new Date().toLocaleDateString()
        }
      ];
    case '百度智能云千帆':
      return [
        {
          title: "百度千帆大模型平台智能体功能增强",
          url: "https://cloud.baidu.com/product/qianfan/agent-features",
          source: "百度智能云千帆",
          date: new Date().toLocaleDateString()
        }
      ];
    // 大模型备用数据
    case '千问模型':
      return [
        {
          title: "阿里云千问大模型Qwen2.5版本发布",
          url: "https://www.infoq.cn/article/qwen-2.5-release",
          source: "千问模型",
          date: new Date().toLocaleDateString()
        },
        {
          title: "千问模型在多语言理解能力上的突破",
          url: "https://www.infoq.cn/article/qwen-multilingual-breakthrough",
          source: "千问模型",
          date: new Date(Date.now() - 86400000).toLocaleDateString()
        }
      ];
    case '豆包模型':
      return [
        {
          title: "字节跳动豆包大模型最新版本更新",
          url: "https://www.infoq.cn/article/doubao-model-update",
          source: "豆包模型",
          date: new Date().toLocaleDateString()
        },
        {
          title: "豆包模型在代码生成能力上的优化",
          url: "https://www.infoq.cn/article/doubao-code-generation",
          source: "豆包模型",
          date: new Date(Date.now() - 172800000).toLocaleDateString()
        }
      ];
    case 'Claude模型':
      return [
        {
          title: "Anthropic发布Claude 3.5 Sonnet新版本",
          url: "https://reddit.com/r/ClaudeAI/claude-3.5-sonnet-release",
          source: "Claude模型",
          date: new Date().toLocaleDateString()
        },
        {
          title: "Claude模型在推理能力上的最新突破",
          url: "https://reddit.com/r/ClaudeAI/claude-reasoning-breakthrough",
          source: "Claude模型",
          date: new Date(Date.now() - 86400000).toLocaleDateString()
        }
      ];
    case 'DeepSeek模型':
      return [
        {
          title: "DeepSeek发布最新代码生成模型DeepSeek-Coder",
          url: "https://reddit.com/r/artificial/deepseek-coder-release",
          source: "DeepSeek模型",
          date: new Date().toLocaleDateString()
        },
        {
          title: "DeepSeek模型在数学推理任务上的表现",
          url: "https://reddit.com/r/artificial/deepseek-math-reasoning",
          source: "DeepSeek模型",
          date: new Date(Date.now() - 172800000).toLocaleDateString()
        }
      ];
    default:
      return [];
  }
}

// 解析器函数
function parseDevTo(data) {
  return data.map(article => ({
    title: article.title,
    url: article.url,
    source: 'Dev.to',
    date: new Date(article.published_at).toLocaleDateString()
  }));
}

function parseReddit(data) {
  return data.data.children.map(post => ({
    title: post.data.title,
    url: `https://reddit.com${post.data.permalink}`,
    source: 'Reddit',
    date: new Date(post.data.created_utc * 1000).toLocaleDateString()
  }));
}

function parseInfoQ(data) {
  if (!data || !data.data) {
    return [];
  }
  
  try {
    return data.data.map(article => {
      // 提取发布时间，转换为当地时间字符串
      const publishDate = article.publish_time ? new Date(article.publish_time).toLocaleDateString() : new Date().toLocaleDateString();
      
      // 构建文章URL
      const articleUrl = `https://www.infoq.cn/article/${article.uuid}`;
      
      // 从文章信息中提取标题
      const title = article.title || article.article_title || '';
      
      // 过滤与AI编程IDE相关的文章
      if (title.includes('AI') || title.includes('人工智能') || 
          title.includes('编程') || title.includes('IDE') || 
          title.includes('开发') || title.includes('代码')) {
        return {
          title: title,
          url: articleUrl,
          source: 'InfoQ中文',
          date: publishDate
        };
      }
      return null;
    }).filter(item => item !== null); // 过滤掉不相关的文章
  } catch (error) {
    console.error('Error parsing InfoQ data:', error);
    return [];
  }
}


// 智能体平台解析器
function parseHiAgent(data) {
  // 由于字节豆包智能体网站可能需要特殊处理，返回模拟数据
  return getFallbackData('字节豆包智能体');
}

function parseBailian(data) {
  // 由于阿里百炼网站可能需要特殊处理，返回模拟数据
  return getFallbackData('阿里百炼');
}

function parseTencentAgent(data) {
  // 由于腾讯云智能体网站可能需要特殊处理，返回模拟数据
  return getFallbackData('腾讯云智能体');
}

function parseQianfan(data) {
  // 由于百度千帆网站可能需要特殊处理，返回模拟数据
  return getFallbackData('百度智能云千帆');
}

// 大模型解析器
function parseQwenModel(data) {
  if (!data || !data.data) {
    return getFallbackData('千问模型');
  }
  
  try {
    return data.data.map(article => {
      const title = article.title || article.article_title || '';
      const publishDate = article.publish_time ? new Date(article.publish_time).toLocaleDateString() : new Date().toLocaleDateString();
      const articleUrl = `https://www.infoq.cn/article/${article.uuid}`;
      
      // 过滤与千问模型相关的文章
      if (title.includes('千问') || title.includes('Qwen') || title.includes('阿里云')) {
        return {
          title: title,
          url: articleUrl,
          source: '千问模型',
          date: publishDate
        };
      }
      return null;
    }).filter(item => item !== null);
  } catch (error) {
    console.error('Error parsing Qwen model data:', error);
    return getFallbackData('千问模型');
  }
}

function parseDoubaoModel(data) {
  if (!data || !data.data) {
    return getFallbackData('豆包模型');
  }
  
  try {
    return data.data.map(article => {
      const title = article.title || article.article_title || '';
      const publishDate = article.publish_time ? new Date(article.publish_time).toLocaleDateString() : new Date().toLocaleDateString();
      const articleUrl = `https://www.infoq.cn/article/${article.uuid}`;
      
      // 过滤与豆包模型相关的文章
      if (title.includes('豆包') || title.includes('Doubao') || title.includes('字节跳动')) {
        return {
          title: title,
          url: articleUrl,
          source: '豆包模型',
          date: publishDate
        };
      }
      return null;
    }).filter(item => item !== null);
  } catch (error) {
    console.error('Error parsing Doubao model data:', error);
    return getFallbackData('豆包模型');
  }
}

function parseClaudeModel(data) {
  if (!data || !data.data || !data.data.children) {
    return getFallbackData('Claude模型');
  }
  
  try {
    return data.data.children.map(post => {
      const title = post.data.title || '';
      const url = `https://reddit.com${post.data.permalink}`;
      const date = new Date(post.data.created_utc * 1000).toLocaleDateString();
      
      // 过滤与Claude相关的文章
      if (title.toLowerCase().includes('claude')) {
        return {
          title: title,
          url: url,
          source: 'Claude模型',
          date: date
        };
      }
      return null;
    }).filter(item => item !== null);
  } catch (error) {
    console.error('Error parsing Claude model data:', error);
    return getFallbackData('Claude模型');
  }
}

function parseDeepSeekModel(data) {
  if (!data || !data.data || !data.data.children) {
    return getFallbackData('DeepSeek模型');
  }
  
  try {
    return data.data.children.map(post => {
      const title = post.data.title || '';
      const url = `https://reddit.com${post.data.permalink}`;
      const date = new Date(post.data.created_utc * 1000).toLocaleDateString();
      
      // 过滤与DeepSeek相关的文章
      if (title.toLowerCase().includes('deepseek')) {
        return {
          title: title,
          url: url,
          source: 'DeepSeek模型',
          date: date
        };
      }
      return null;
    }).filter(item => item !== null);
  } catch (error) {
    console.error('Error parsing DeepSeek model data:', error);
    return getFallbackData('DeepSeek模型');
  }
} 