import "dotenv/config";
import app from "./index.js";

const port = Number(process.env.PORT) || 3001;
const server = app.listen(port, () => {
  console.log(`Little Academy API listening on http://localhost:${port}`);
});

function stop() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
