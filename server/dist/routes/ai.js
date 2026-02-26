import { Router } from 'express';
import { z } from 'zod';
import { InstrumentTypes } from '../models/Track.js';
export const aiRouter = Router();
const SuggestSchema = z.object({
    prompt: z.string().min(1).max(500),
    instrumentType: z.enum(InstrumentTypes).optional(),
});
// MVP "AI": deterministic prompt -> FX settings.
// Later: swap this handler to call a real LLM and/or retrieve from Presets in Mongo.
aiRouter.post('/ai/suggest', async (req, res) => {
    const { prompt, instrumentType } = SuggestSchema.parse(req.body);
    const p = prompt.toLowerCase();
    const base = {
        drive: 0,
        reverb: 0.2,
        delay: 0.1,
        chorus: 0,
        eqLow: 0,
        eqMid: 0,
        eqHigh: 0,
    };
    const out = { ...base };
    if (p.includes('fuzzy') || p.includes('distort') || p.includes('rock')) {
        out.drive = 0.75;
        out.reverb = 0.15;
        out.delay = 0.05;
        out.eqLow = 2;
        out.eqMid = 3;
        out.eqHigh = 4;
    }
    if (p.includes('vintage') || p.includes('warm') || p.includes('calm')) {
        out.drive = Math.max(out.drive, 0.1);
        out.reverb = Math.max(out.reverb, 0.45);
        out.delay = Math.max(out.delay, 0.18);
        out.chorus = Math.max(out.chorus, 0.25);
        out.eqHigh = Math.min(out.eqHigh, -2);
        out.eqLow = Math.max(out.eqLow, 2);
    }
    if (p.includes('spacey') || p.includes('ambient')) {
        out.reverb = Math.max(out.reverb, 0.75);
        out.delay = Math.max(out.delay, 0.35);
        out.chorus = Math.max(out.chorus, 0.2);
        out.eqMid = Math.min(out.eqMid, -2);
    }
    res.json({
        suggestion: {
            instrumentType: instrumentType ?? null,
            fx: out,
        },
    });
});
