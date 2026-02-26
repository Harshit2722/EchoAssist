import { Router } from 'express';
import { z } from 'zod';
import { PresetModel } from '../models/Preset.js';
import { InstrumentTypes } from '../models/Track.js';
export const presetsRouter = Router();
presetsRouter.get('/presets', async (req, res) => {
    const instrumentType = req.query.instrumentType;
    const query = {};
    if (typeof instrumentType === 'string' && instrumentType.length > 0) {
        query.instrumentType = instrumentType;
    }
    const presets = await PresetModel.find(query).sort({ updatedAt: -1 }).lean();
    res.json({ presets });
});
const CreatePresetSchema = z.object({
    name: z.string().min(1).max(80),
    instrumentType: z.enum(InstrumentTypes),
    tags: z.array(z.string().min(1).max(40)).default([]),
    description: z.string().max(280).default(''),
    fx: z.object({
        drive: z.number().min(0).max(1).default(0),
        reverb: z.number().min(0).max(1).default(0.2),
        delay: z.number().min(0).max(1).default(0.1),
        chorus: z.number().min(0).max(1).default(0),
        eqLow: z.number().min(-18).max(18).default(0),
        eqMid: z.number().min(-18).max(18).default(0),
        eqHigh: z.number().min(-18).max(18).default(0)
    })
});
presetsRouter.post('/presets', async (req, res) => {
    const data = CreatePresetSchema.parse(req.body);
    const preset = await PresetModel.create(data);
    res.status(201).json({ preset });
});
