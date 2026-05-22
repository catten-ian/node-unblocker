# Node-Unblocker Proxy

A simple web proxy server built with Node.js and Express, powered by the Unblocker library.

## 🌟 Features

- **Web Proxy**: Bypass restrictions and access blocked websites
- **Clean UI**: Modern, user-friendly interface with gradient design
- **Easy to Use**: Just enter the URL and click "Go"
- **Lightweight**: Minimal dependencies, fast performance

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js v4.18.2
- **Proxy Engine**: Unblocker v2.3.1
- **Port**: 8081 (configurable)

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/catten-ian/node-unblocker.git
cd node-unblocker

# Install dependencies
npm install

# Start the server
node index.js
```

The proxy will be available at `http://localhost:8081`

## 🚀 Deployment

This project is deployed on a Debian server with Caddy reverse proxy.

### Production Setup

1. **Install dependencies**:
   ```bash
   npm install --production
   ```

2. **Run with PM2** (recommended for production):
   ```bash
   pm2 start index.js --name node-unblocker
   pm2 save
   pm2 startup
   ```

3. **Configure reverse proxy** (Caddy example):
   ```
   proxy.yourdomain.com {
       reverse_proxy localhost:8081
   }
   ```

## 📝 Configuration

The server runs on port 8081 by default. To change the port, edit `index.js`:

```javascript
const port = 8081; // Change to your desired port
```

## 🔒 Security Notes

- This proxy is intended for legitimate use only
- Always respect website terms of service
- Consider implementing authentication for production use
- Monitor usage to prevent abuse

## 📄 License

ISC License

## 🤝 Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

## 📮 Contact

- **GitHub**: [@catten-ian](https://github.com/catten-ian)

---

Made with ❤️ by catten-ian
