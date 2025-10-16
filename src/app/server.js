const https = require('https')
const fs = require('fs')
const path = require('path')

// Create self-signed certificate for development/testing
const certDir = '/tmp/certs'
if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir, { recursive: true })
}

// Generate self-signed certificate if it doesn't exist
const certPath = path.join(certDir, 'server.crt')
const keyPath = path.join(certDir, 'server.key')

if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
    const { execSync } = require('child_process')
    try {
        // Generate private key
        execSync(`openssl genrsa -out ${keyPath} 2048`, { stdio: 'inherit' })
        // Generate self-signed certificate
        execSync(`openssl req -new -x509 -key ${keyPath} -out ${certPath} -days 365 -subj "/C=US/ST=CA/L=SF/O=LocalStack/CN=localhost"`, { stdio: 'inherit' })
        console.log('Generated self-signed certificate for HTTPS')
    } catch (error) {
        console.error('Failed to generate certificate:', error.message)
        process.exit(1)
    }
}

// HTTPS server options
const options = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath)
}

const server = https.createServer(options, (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ message: "Hi LocalStack over HTTPS!" }))
})

const PORT = 30443
const HOST = '0.0.0.0'

server.listen(PORT, HOST, () => {
    console.log(`Server running on https://${HOST}:${PORT}/`)
})
