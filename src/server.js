import app from "./app.js";
import env from "./config/env.js";

const PORT = process.env.PORT || 4000;

async function start() {
  app.listen(env.port, () => {
    console.log(`TaskFlow API listening on port ${env.port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
