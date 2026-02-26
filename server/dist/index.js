import 'dotenv/config';
import { readEnv } from './env.js';
import { connectDb } from './db.js';
import { createApp } from './app.js';
async function main() {
    const env = readEnv(process.env);
    await connectDb(env.MONGODB_URI);
    const app = createApp(env.CORS_ORIGIN);
    app.listen(env.PORT, () => {
        // eslint-disable-next-line no-console
        console.log(`API listening on http://localhost:${env.PORT}`);
    });
}
main().catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
});
