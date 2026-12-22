const express = require('express')
require('dotenv').config({ quiet: true })

const { PROXY_URL, GROUP_TOKEN, SERVER_URL } = process.env
const port = Number(process.env.PORT || 3001)

if (!PROXY_URL || !GROUP_TOKEN) {
    console.error('Set PROXY_URL and GROUP_TOKEN before starting the tiny server.')
    process.exit(1)
}

const app = express()

app.get('/', (req, res) => {
    res.json({ message: 'Hello from the tiny server!', port: req.socket.localPort })
})

app.get('/health', (req, res) => {
    console.log("got a health check from proxy!!!")
    res.json({ status: 'ok' })
})

app.get('/api/items', (req, res) => {
    res.json([
        { id: 1, name: 'Notebook' },
        { id: 2, name: 'Pencil' },
        { id: 3, name: 'Eraser' }
    ])
})

async function register(url) {
    const response = await fetch(new URL('/register/server', PROXY_URL), {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${GROUP_TOKEN}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000)
    })

    await response.body?.cancel()
    if (!response.ok) {
        throw new Error(`Proxy returned HTTP ${response.status} ${response.statusText}.`)
    }

    console.log(`Registered ${url} with the proxy.`)
}

const server = app.listen(port, (error) => {
    if (error) {
        console.error(`Could not start the tiny server: ${error.message}`)
        process.exitCode = 1
        return
    }

    const listeningPort = server.address().port
    const url = SERVER_URL || `http://127.0.0.1:${listeningPort}`
    console.log(`Tiny server listening on port ${listeningPort}.`)
    register(url).catch((error) => {
        console.error(`Could not register the tiny server: ${error.message}`)
    })
})
