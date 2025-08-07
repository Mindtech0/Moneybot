const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const qrcode = require("qrcode");
const { Client } = require("whatsapp-web.js");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static("public"));

let clients = {}; // Stores WhatsApp clients against codes

// Generate 8-digit code
function generateCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

app.post("/generate", (req, res) => {
  const { number } = req.body;
  if (!number || !number.startsWith("+254")) {
    return res.status(400).json({ error: "Invalid number. Must start with +254" });
  }

  const code = generateCode();

  const client = new Client({
    puppeteer: { headless: true, args: ["--no-sandbox"] }
  });

  clients[code] = { client, number };

  client.on("qr", (qr) => {
    io.emit("qr", { qr, code });
  });

  client.on("ready", () => {
    const key = "XMD-" + Math.random().toString(36).substring(2, 10).toUpperCase();
    client.sendMessage(number, `✅ Your bot key: *${key}*\nUse it to activate your bot.`);
    io.emit("connected", { code, number, key });
  });

  client.initialize();

  res.json({ code });
});

io.on("connection", (socket) => {
  console.log("Client connected to socket");
});

server.listen(PORT, () => console.log("Server running on port", PORT));