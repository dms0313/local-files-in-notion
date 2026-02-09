import { app, BrowserWindow, shell } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import http from 'http'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SERVER_PORT = 54321

// The identifier for the singleton lock
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
    app.quit()
} else {
    app.on('second-instance', (event, commandLine, workingDirectory) => {
        // Someone tried to run a second instance, we should focus our window.
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore()
            mainWindow.focus()

            // Handle the protocol url from the second instance
            const notionUrl = commandLine.find(arg => arg.startsWith('notion-local://'))
            if (notionUrl) {
                handleNotionUrl(notionUrl)
            }
        }
    })

    // Create mainWindow, load the rest of the app, etc...
    app.whenReady().then(() => {
        createWindow()
        startLocalServer()

        // Register protocol (Legacy/Backup)
        if (process.defaultApp) {
            if (process.argv.length >= 2) {
                app.setAsDefaultProtocolClient('notion-local', process.execPath, [path.resolve(process.argv[1])])
            }
        } else {
            app.setAsDefaultProtocolClient('notion-local')
        }

        // Check for protocol on startup (Windows)
        const startupUrl = process.argv.find(arg => arg.startsWith('notion-local://'))
        if (startupUrl) {
            handleNotionUrl(startupUrl)
        }
    })
}

let mainWindow: BrowserWindow | null = null

function startLocalServer() {
    const server = http.createServer(async (req, res) => {
        // Enable CORS
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')

        if (req.method === 'OPTIONS') {
            res.writeHead(200)
            res.end()
            return
        }

        const requestUrl = req.url || ''
        console.log(`[Server] Incoming request: ${requestUrl}`)

        const url = new URL(requestUrl, `http://localhost:${SERVER_PORT}`)

        if (url.pathname === '/open') {
            const payload = url.searchParams.get('payload')
            if (payload) {
                console.log('[Server] Payload received')
                try {
                    const decoded = Buffer.from(payload, 'base64').toString('utf-8')
                    console.log(`[Server] Decoded JSON: ${decoded}`)

                    const data = JSON.parse(decoded)
                    const { action, path: targetPath } = data

                    if (targetPath) {
                        console.log(`[Server] Action: ${action}, Path: ${targetPath}`)

                        // Attempt to open
                        let success = true
                        let errorMsg = ''

                        if (action === 'reveal') {
                            shell.showItemInFolder(targetPath)
                        } else {
                            const error = await shell.openPath(targetPath)
                            if (error) {
                                console.error('[Server] Shell Error:', error)
                                success = false
                                errorMsg = error
                            }
                        }

                        if (success) {
                            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
                            res.end(`
                                <html>
                                <head><title>Opening...</title></head>
                                <body style="background:#111827; color:white; font-family:sans-serif; display:flex; justify-content:center; align-items:center; height:100vh; margin:0;">
                                    <p>Opening file... This tab will close automatically.</p>
                                    <script>
                                        // Try to close immediately
                                        window.close();
                                        // If that doesn't work (some browsers block it), show a message
                                        setTimeout(function() {
                                            document.body.innerHTML = '<p style="text-align:center">File opened! You can close this tab.</p>';
                                        }, 500);
                                    </script>
                                </body>
                                </html>
                            `)
                        } else {
                            res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' })
                            res.end(`<h1>Error Opening File</h1><p>${errorMsg}</p>`)
                        }
                        return
                    }
                } catch (e) {
                    console.error('[Server] Failed to process payload:', e)
                    res.writeHead(400, { 'Content-Type': 'text/html' })
                    res.end(`<h1>Invalid Request</h1><p>Failed to parse payload.</p>`)
                    return
                }
            } else {
                console.log('[Server] No payload found in request')
            }
        } else {
            console.log(`[Server] Ignoring path: ${url.pathname}`)
        }

        res.writeHead(404)
        res.end('Not Found')
    })

    server.listen(SERVER_PORT, '127.0.0.1', () => {
        console.log(`Local server listening on port ${SERVER_PORT}`)
    })
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.mjs'),
            nodeIntegration: false,
            contextIsolation: true,
        },
        title: "Notion Local File Linker",
        autoHideMenuBar: true,
        backgroundColor: '#111827',
    })

    if (process.env.VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
    }
}

async function handleNotionUrl(url: string) {
    console.log('Processing URL:', url)
    try {
        const base64Content = url.replace('notion-local://', '').replace('/', '')

        const decoded = Buffer.from(base64Content, 'base64').toString('utf-8')
        const payload = JSON.parse(decoded)

        const { action, path: targetPath } = payload

        if (targetPath) {
            console.log(`Action: ${action}, Path: ${targetPath}`)

            if (action === 'reveal') {
                shell.showItemInFolder(targetPath)
            } else {
                const error = await shell.openPath(targetPath)
                if (error) {
                    console.error('Failed to open path:', error)
                }
            }
        }
    } catch (e) {
        console.error('Failed to parse URL:', e)
    }
}

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})
