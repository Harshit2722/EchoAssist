import { Router } from 'express';
import { z } from 'zod';
import { TrackModel } from '../models/Track.js';
import { HttpError } from '../http.js';
export const tracksRouter = Router();
const PatchTrackSchema = z.object({
    name: z.string().min(1).max(80).optional(),
    volume: z.number().min(0).max(1).optional(),
    pan: z.number().min(-1).max(1).optional(),
    fx: z
        .object({
        drive: z.number().min(0).max(1).optional(),
        reverb: z.number().min(0).max(1).optional(),
        delay: z.number().min(0).max(1).optional(),
        chorus: z.number().min(0).max(1).optional(),
        eqLow: z.number().min(-18).max(18).optional(),
        eqMid: z.number().min(-18).max(18).optional(),
        eqHigh: z.number().min(-18).max(18).optional(),
    })
        .partial()
        .optional(),
});
tracksRouter.patch('/tracks/:trackId', async (req, res) => {
    const patch = PatchTrackSchema.parse(req.body);
    const update = { ...patch };
    if (patch.fx) {
        for (const [k, v] of Object.entries(patch.fx)) {
            update[`fx.${k}`] = v;
        }
        delete update.fx;
    }
    const track = await TrackModel.findByIdAndUpdate(req.params.trackId, update, {
        new: true,
    }).lean();
    if (!track)
        throw new HttpError(404, 'Track not found');
    res.json({ track });
});
tracksRouter.delete('/tracks/:trackId', async (req, res) => {
    const track = await TrackModel.findByIdAndDelete(req.params.trackId).lean();
    if (!track)
        throw new HttpError(404, 'Track not found');
    res.json({ ok: true });
});
