const app = require('./app');
const connectDB = require('./config/db');
const { runSeed } = require('./services/seed.service');
const { port } = require('./config/env');

async function main() {
  await connectDB();
  await runSeed();
  app.listen(port, () => {
    console.log(`Carbon Clarity API listening on port ${port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
