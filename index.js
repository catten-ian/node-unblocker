const express = require('express');
const Unblocker = require('unblocker');

const app = express();
const port = 8081;

app.set('trust proxy', true);

const homePage = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Node-Unblocker Proxy</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            background: white;
            padding: 40px;
            border-radius: 15px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        h1 { color: #333; margin-bottom: 10px; }
        .subtitle { color: #666; margin-bottom: 30px; }
        .input-group { display: flex; gap: 10px; margin: 20px 0; }
        input[type="text"] {
            flex: 1;
            padding: 15px;
            border: 2px solid #ddd;
            border-radius: 8px;
            font-size: 16px;
        }
        input[type="text"]:focus {
            outline: none;
            border-color: #667eea;
        }
        button {
            padding: 15px 35px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
        }
        button:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 20px rgba(102, 126, 234, 0.4);
        }
        .examples {
            margin-top: 30px;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 8px;
        }
        .examples h3 { margin-top: 0; color: #333; }
        .examples a {
            display: inline-block;
            margin: 5px 10px 5px 0;
            padding: 8px 15px;
            background: #e9ecef;
            border-radius: 20px;
            text-decoration: none;
            color: #495057;
            font-size: 14px;
        }
        .examples a:hover { background: #dee2e6; }
        .note { color: #888; font-size: 14px; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🌐 Node-Unblocker Proxy</h1>
        <p class="subtitle">访问被屏蔽的网站，自由浏览互联网</p>
        <div class="input-group">
            <input type="text" id="urlInput" placeholder="输入网址 (例如: https://google.com)">
            <button id="goBtn">访问</button>
        </div>
        <script>
        function goProxy() {
            var url = document.getElementById('urlInput').value.trim();
            if (!url) return;
            if (!url.match(/^https?:\\/\\//i)) {
                url = 'https://' + url;
            }
            window.location.href = '/proxy/' + url;
        }
        document.getElementById('goBtn').addEventListener('click', goProxy);
        document.getElementById('urlInput').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') goProxy();
        });
        </script>
        <div class="examples">
            <h3>快速访问</h3>
            <a href="/proxy/https://www.google.com/">Google</a>
            <a href="/proxy/https://www.youtube.com/">YouTube</a>
            <a href="/proxy/https://github.com/">GitHub</a>
            <a href="/proxy/https://twitter.com/">Twitter</a>
            <a href="/proxy/https://www.reddit.com/">Reddit</a>
        </div>
        <p class="note">💡 提示：直接在地址栏输入 /proxy/https://目标网址 也可以快速访问</p>
    </div>
</body>
</html>`;

// HTML 处理
function processHtml(data) {
    if (data.headers && data.headers['content-type'] &&
        data.headers['content-type'].includes('text/html')) {

        const Transform = require('stream').Transform;
        const htmlProcessor = new Transform({
            transform(chunk, encoding, callback) {
                let html = chunk.toString();

                // 修复表单 action
                html = html.replace(/action=["']([^"']+)["']/gi, (match, url) => {
                    // 如果已经被代理，跳过
                    if (url.includes('/proxy/')) {
                        return match;
                    }
                    if (url.startsWith('http://') || url.startsWith('https://')) {
                        return 'action="/proxy/' + url + '"';
                    } else if (url.startsWith('/')) {
                        const baseUrl = data.url;
                        if (baseUrl) {
                            try {
                                const urlObj = new URL(baseUrl);
                                return 'action="/proxy/' + urlObj.origin + url + '"';
                            } catch(e) {}
                        }
                    }
                    return match;
                });

                // reCAPTCHA iframe: 恢复原始 URL
                html = html.replace(/src=["'](\/proxy\/https?:\/\/[^"']*recaptcha[^"']*)["']/gi, (match, proxyUrl) => {
                    const originalUrl = proxyUrl.replace('/proxy/', '');
                    return 'src="' + originalUrl + '"';
                });

                this.push(Buffer.from(html));
                callback();
            }
        });

        data.stream = data.stream.pipe(htmlProcessor);
    }
}

// JavaScript 处理
function processJavaScript(data) {
    const contentType = data.headers && data.headers['content-type'];
    if (contentType && contentType.includes('javascript')) {
        const Transform = require('stream').Transform;
        const jsProcessor = new Transform({
            transform(chunk, encoding, callback) {
                let js = chunk.toString();

                // reCAPTCHA 特殊处理：恢复 __recaptcha_api 变量
                js = js.replace(/w\['__recaptcha_api'\]='\/proxy\/https?:\/\/[^']+'/gi,
                    "w['__recaptcha_api']='https://www.google.com/recaptcha/api2/'");

                // 重写 URL，但排除 reCAPTCHA 和 gstatic
                js = js.replace(/https?:\/\/([a-zA-Z0-9.-]+)(\/[^"'\s]*)?/g, (match, domain, path) => {
                    if (match.includes('/proxy/') ||
                        match.includes('recaptcha') ||
                        domain.includes('gstatic.com')) {
                        return match;
                    }
                    return '/proxy/' + match;
                });

                this.push(Buffer.from(js));
                callback();
            }
        });

        data.stream = data.stream.pipe(jsProcessor);
    }
}

const unblocker = Unblocker({
    prefix: '/proxy',
    requestMiddleware: [
        function(data) {
            if (data.url) {
                try {
                    const urlObj = new URL(data.url);
                    data.headers.host = urlObj.hostname;
                    delete data.headers['accept-encoding'];
                } catch(e) {
                    console.error('URL parse error:', e);
                }
            }
        }
    ],
    responseMiddleware: [
        processHtml,
        processJavaScript,
        // 处理 Cookie：缩短 Path + 限制数量
        function(data) {
            if (data.headers && data.headers["set-cookie"]) {
                let cookies = data.headers["set-cookie"];
                if (Array.isArray(cookies)) {
                    cookies = cookies.map(cookie => {
                        return cookie.replace(/Path=\/proxy\/https?:\/\/[^;]+/gi, "Path=/proxy");
                    });
                    if (cookies.length > 3) {
                        cookies = cookies.slice(0, 3);
                    }
                    data.headers["set-cookie"] = cookies;
                }
            }
        }
    ]
});

app.get('/', (req, res) => res.send(homePage));
app.get('/proxy', (req, res) => res.send(homePage));
app.get('/proxy/', (req, res) => res.send(homePage));

app.use(unblocker);

app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    res.status(500).send('Proxy error: ' + err.message);
});

app.listen(port, () => console.log(`Node-Unblocker running on port ${port}`));
