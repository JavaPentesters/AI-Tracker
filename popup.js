document.addEventListener('DOMContentLoaded', () => {
  const newsList = document.getElementById('news-list');
  const loading = document.getElementById('loading');
  const tabButtons = document.querySelectorAll('.tab-btn');
  let currentTab = 'all';

  // 初始化标签页点击事件
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      currentTab = button.dataset.tab;
      fetchNews(currentTab);
    });
  });

  // 获取新闻数据
  async function fetchNews(tab) {
    try {
      loading.classList.add('active');
      newsList.innerHTML = '';

      const response = await chrome.runtime.sendMessage({
        action: 'fetchNews',
        tab: tab
      });

      if (response.news) {
        displayNews(response.news);
      } else if (response.error) {
        console.error('Error:', response.error);
        newsList.innerHTML = '<div class="error">获取新闻失败，请稍后重试</div>';
      }
    } catch (error) {
      console.error('Error fetching news:', error);
      newsList.innerHTML = '<div class="error">获取新闻失败，请稍后重试</div>';
    } finally {
      loading.classList.remove('active');
    }
  }

  // 显示新闻列表
  function displayNews(news) {
    if (news.length === 0) {
      newsList.innerHTML = '<div class="no-news">暂无相关新闻</div>';
      return;
    }

    // 按来源分组
    const groupedNews = {};
    news.forEach(item => {
      if (!groupedNews[item.source]) {
        groupedNews[item.source] = [];
      }
      groupedNews[item.source].push(item);
    });

    // 创建HTML
    let html = '';
    for (const source in groupedNews) {
      html += `<div class="news-source-group">
                <h2 class="source-title">${source}</h2>
                <div class="source-news">`;
      
      groupedNews[source].forEach(item => {
        html += `
          <div class="news-item">
            <a href="${item.url}" target="_blank" class="news-title">${item.title}</a>
            <div class="news-meta">
              <span class="news-date">${item.date}</span>
            </div>
          </div>
        `;
      });
      
      html += `</div></div>`;
    }

    newsList.innerHTML = html;
  }

  // 初始加载
  fetchNews(currentTab);
}); 