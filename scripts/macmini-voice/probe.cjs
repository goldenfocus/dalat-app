// Standalone, loopback-only listener for a private SSH forward over Tailscale.
const { createServer } = require("node:http");
const { handleVoice } = require("./handler.cjs");
createServer((req, res) => {
  if (req.method === "POST" && req.url === "/voice") return handleVoice(req, res);
  res.writeHead(404).end();
}).listen(11511, "127.0.0.1");
