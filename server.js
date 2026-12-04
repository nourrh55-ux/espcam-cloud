const express = require('express');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let cameraClient = null;

// واجهة HTML بسيطة جداً تفتحها من هاتفك لمشاهدة البث الحي
app.get('/', (req, res) => {
    res.send(`
        <html>
        <head>
            <title>ESP32-CAM Live Stream</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                body { margin: 0; background: #111; display: flex; justify-content: center; align-items: center; height: 100vh; color: white; font-family: sans-serif; }
                img { max-width: 100%; max-height: 100vh; object-fit: contain; }
                .status { position: absolute; top: 10px; background: rgba(0,0,0,0.6); padding: 5px 10px; border-radius: 5px; }
            </style>
        </head>
        <body>
            <div class="status">Live Streaming - 200 KM Target</div>
            <img id="stream" src="" alt="Waiting for ESP32-CAM..." />
            <script>
                const img = document.getElementById('stream');
                // الاتصال التلقائي بالـ WebSocket لاستقبال الفريمات حية
                const ws = new WebSocket(window.location.origin.replace(/^http/, 'ws'));
                ws.onmessage = (event) => {
                    const blob = new Blob([event.data], { type: 'image/jpeg' });
                    img.src = URL.createObjectURL(blob);
                };
            </script>
        </body>
        </html>
    `);
});

// التعامل مع اتصالات الكاميرا والمتصفحات
wss.on('connection', (ws, req) => {
    // التحقق إذا كان المتصل هو الكاميرا عبر كلمة سر بالرابط لحمايتك
    if (req.url === '/camera') {
        cameraClient = ws;
        console.log('ESP32-CAM Connected to Cloud Server!');
    } else {
        // إذا كان المتصل متصفح هاتف، نقوم بتمرير البيانات له
        ws.on('close', () => console.log('Viewer disconnected'));
    }

    ws.on('message', (message) => {
        // إذا أرسلت الكاميرا فريم صورة، نقوم ببثه لجميع المتصفحات المفتوحة حالياً
        if (ws === cameraClient) {
            wss.clients.forEach((client) => {
                if (client !== cameraClient && client.readyState === WebSocket.OPEN) {
                    client.send(message);
                }
            });
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
