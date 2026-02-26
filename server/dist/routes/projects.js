import { Router } from 'express';
import { z } from 'zod';
import { ProjectModel } from '../models/Project.js';
import { TrackModel, InstrumentTypes } from '../models/Track.js';
import { HttpError } from '../http.js';
export const projectsRouter = Router();
const CreateProjectSchema = z.object({
    name: z.string().min(1).max(80),
    bpm: z.number().int().min(40).max(240).optional(),
});
projectsRouter.get('/projects', async (_req, res) => {
    const projects = await ProjectModel.find().sort({ updatedAt: -1 }).lean();
    res.json({ projects });
});
projectsRouter.post('/projects', async (req, res) => {
    const data = CreateProjectSchema.parse(req.body);
    const project = await ProjectModel.create({ name: data.name, bpm: data.bpm ?? 120 });
    res.status(201).json({ project });
});
projectsRouter.get('/projects/:projectId', async (req, res) => {
    const project = await ProjectModel.findById(req.params.projectId).lean();
    if (!project)
        throw new HttpError(404, 'Project not found');
    res.json({ project });
});
const PatchProjectSchema = z.object({
    name: z.string().min(1).max(80).optional(),
    bpm: z.number().int().min(40).max(240).optional(),
});
projectsRouter.patch('/projects/:projectId', async (req, res) => {
    const patch = PatchProjectSchema.parse(req.body);
    const project = await ProjectModel.findByIdAndUpdate(req.params.projectId, patch, {
        new: true,
    }).lean();
    if (!project)
        throw new HttpError(404, 'Project not found');
    res.json({ project });
});
projectsRouter.delete('/projects/:projectId', async (req, res) => {
    const project = await ProjectModel.findByIdAndDelete(req.params.projectId).lean();
    if (!project)
        throw new HttpError(404, 'Project not found');
    await TrackModel.deleteMany({ projectId: req.params.projectId });
    res.json({ ok: true });
});
projectsRouter.get('/projects/:projectId/tracks', async (req, res) => {
    const tracks = await TrackModel.find({ projectId: req.params.projectId })
        .sort({ createdAt: 1 })
        .lean();
    res.json({ tracks });
});
const CreateTrackSchema = z.object({
    name: z.string().min(1).max(80),
    instrumentType: z.enum(InstrumentTypes),
});
projectsRouter.post('/projects/:projectId/tracks', async (req, res) => {
    const project = await ProjectModel.findById(req.params.projectId).lean();
    if (!project)
        throw new HttpError(404, 'Project not found');
    const data = CreateTrackSchema.parse(req.body);
    const track = await TrackModel.create({
        projectId: req.params.projectId,
        name: data.name,
        instrumentType: data.instrumentType,
    });
    res.status(201).json({ track });
});
