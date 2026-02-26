import express from 'express';
import cors from 'cors';
import { healthRouter } from './routes/health.js';
import { projectsRouter } from './routes/projects.js';
import { tracksRouter } from './routes/tracks.js';
import { presetsRouter } from './routes/presets.js';
import { aiRouter } from './routes/ai.js';
import { errorHandler, notFound } from './http.js';
export function createApp(corsOrigin) {
    const app = express();
    app.use(cors({
        origin: corsOrigin,
        credentials: true,
    }));
    app.use(express.json({ limit: '1mb' }));
    app.use('/api', healthRouter);
    app.use('/api', projectsRouter);
    app.use('/api', tracksRouter);
    app.use('/api', presetsRouter);
    app.use('/api', aiRouter);
    app.use(notFound);
    app.use(errorHandler);
    return app;
}
