const app = require("./Index");
const http = require("node:http");
const port = Number(process.env.PORT) || 8001;
const server = http.createServer(app);

server.on("error", (error) => {
    console.error(`HTTP server failed to listen on port ${port}:`, error);
    process.exitCode = 1;
});

server.listen(port, "0.0.0.0", () => {
    console.log(`URL shortener listening on port ${port}`);
});
