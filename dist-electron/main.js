import { app as n, shell as d, BrowserWindow as S } from "electron";
import p from "path";
import { fileURLToPath as P } from "url";
import R from "http";
const w = p.dirname(P(import.meta.url)), f = 54321, I = n.requestSingleInstanceLock();
I ? (n.on("second-instance", (r, o, e) => {
  if (i) {
    i.isMinimized() && i.restore(), i.focus();
    const l = o.find((t) => t.startsWith("notion-local://"));
    l && y(l);
  }
}), n.whenReady().then(() => {
  L(), T(), process.defaultApp ? process.argv.length >= 2 && n.setAsDefaultProtocolClient("notion-local", process.execPath, [p.resolve(process.argv[1])]) : n.setAsDefaultProtocolClient("notion-local");
  const r = process.argv.find((o) => o.startsWith("notion-local://"));
  r && y(r);
})) : n.quit();
let i = null;
function T() {
  R.createServer(async (o, e) => {
    if (e.setHeader("Access-Control-Allow-Origin", "*"), e.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS"), o.method === "OPTIONS") {
      e.writeHead(200), e.end();
      return;
    }
    const l = o.url || "";
    console.log(`[Server] Incoming request: ${l}`);
    const t = new URL(l, `http://localhost:${f}`);
    if (t.pathname === "/open") {
      const a = t.searchParams.get("payload");
      if (a) {
        console.log("[Server] Payload received");
        try {
          const s = Buffer.from(a, "base64").toString("utf-8");
          console.log(`[Server] Decoded JSON: ${s}`);
          const v = JSON.parse(s), { action: u, path: c } = v;
          if (c) {
            console.log(`[Server] Action: ${u}, Path: ${c}`);
            let m = !0, g = "";
            if (u === "reveal")
              d.showItemInFolder(c);
            else {
              const h = await d.openPath(c);
              h && (console.error("[Server] Shell Error:", h), m = !1, g = h);
            }
            m ? (e.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }), e.end(`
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
                                    <\/script>
                                </body>
                                </html>
                            `)) : (e.writeHead(500, { "Content-Type": "text/html; charset=utf-8" }), e.end(`<h1>Error Opening File</h1><p>${g}</p>`));
            return;
          }
        } catch (s) {
          console.error("[Server] Failed to process payload:", s), e.writeHead(400, { "Content-Type": "text/html" }), e.end("<h1>Invalid Request</h1><p>Failed to parse payload.</p>");
          return;
        }
      } else
        console.log("[Server] No payload found in request");
    } else
      console.log(`[Server] Ignoring path: ${t.pathname}`);
    e.writeHead(404), e.end("Not Found");
  }).listen(f, "127.0.0.1", () => {
    console.log(`Local server listening on port ${f}`);
  });
}
function L() {
  i = new S({
    width: 800,
    height: 600,
    webPreferences: {
      preload: p.join(w, "preload.mjs"),
      nodeIntegration: !1,
      contextIsolation: !0
    },
    title: "Notion Local File Linker",
    autoHideMenuBar: !0,
    backgroundColor: "#111827"
  }), process.env.VITE_DEV_SERVER_URL ? i.loadURL(process.env.VITE_DEV_SERVER_URL) : i.loadFile(p.join(w, "../dist/index.html"));
}
async function y(r) {
  console.log("Processing URL:", r);
  try {
    const o = r.replace("notion-local://", "").replace("/", ""), e = Buffer.from(o, "base64").toString("utf-8"), l = JSON.parse(e), { action: t, path: a } = l;
    if (a)
      if (console.log(`Action: ${t}, Path: ${a}`), t === "reveal")
        d.showItemInFolder(a);
      else {
        const s = await d.openPath(a);
        s && console.error("Failed to open path:", s);
      }
  } catch (o) {
    console.error("Failed to parse URL:", o);
  }
}
n.on("window-all-closed", () => {
  process.platform !== "darwin" && n.quit();
});
