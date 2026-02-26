import { useEffect, useMemo, useRef, useState } from 'react'
import * as Tone from 'tone'

type FxSettings = {
  drive: number
  reverb: number
  delay: number
  chorus: number
  eqLow: number
  eqMid: number
  eqHigh: number
}

type Preset = {
  id: string
  group: 'Heavy' | 'Ambient' | 'Vintage' | 'Clean'
  name: string
  description: string
  fx: FxSettings
}

const PRESETS: Preset[] = [
  // Heavy
  {
    id: 'heavy-aggressive-distortion',
    group: 'Heavy',
    name: 'Aggressive Distortion',
    description: 'Thick, saturated tone for riffs and solos.',
    fx: { drive: 0.9, reverb: 0.12, delay: 0.06, chorus: 0.05, eqLow: 4, eqMid: 3, eqHigh: 5 },
  },
  {
    id: 'heavy-crunchy-overdrive',
    group: 'Heavy',
    name: 'Crunchy Overdrive',
    description: 'Classic crunch with tight low-end.',
    fx: { drive: 0.65, reverb: 0.15, delay: 0.08, chorus: 0.08, eqLow: 3, eqMid: 2, eqHigh: 3 },
  },
  {
    id: 'heavy-metal-shredder',
    group: 'Heavy',
    name: 'Metal Shredder',
    description: 'Scooped mids and fast response.',
    fx: { drive: 0.95, reverb: 0.1, delay: 0.09, chorus: 0.06, eqLow: 5, eqMid: -4, eqHigh: 6 },
  },
  // Ambient
  {
    id: 'ambient-spacey-reverb',
    group: 'Ambient',
    name: 'Spacey Reverb',
    description: 'Huge, lush tail for floating chords.',
    fx: { drive: 0.15, reverb: 0.85, delay: 0.25, chorus: 0.25, eqLow: 1, eqMid: -2, eqHigh: 2 },
  },
  {
    id: 'ambient-atmospheric-delay',
    group: 'Ambient',
    name: 'Atmospheric Delay',
    description: 'Ping‑pong echoes that fill the room.',
    fx: { drive: 0.2, reverb: 0.65, delay: 0.45, chorus: 0.18, eqLow: 0, eqMid: -1, eqHigh: 3 },
  },
  {
    id: 'ambient-ethereal-wash',
    group: 'Ambient',
    name: 'Ethereal Wash',
    description: 'Washed‑out pad for drones and swells.',
    fx: { drive: 0.1, reverb: 0.9, delay: 0.5, chorus: 0.3, eqLow: 1, eqMid: -3, eqHigh: 1 },
  },
  // Vintage
  {
    id: 'vintage-tube-warmth',
    group: 'Vintage',
    name: 'Tube Warmth',
    description: 'Rounded highs and gentle breakup.',
    fx: { drive: 0.4, reverb: 0.35, delay: 0.12, chorus: 0.12, eqLow: 2, eqMid: 1, eqHigh: -1 },
  },
  {
    id: 'vintage-tape-saturation',
    group: 'Vintage',
    name: 'Tape Saturation',
    description: 'Soft compression and tape‑like roll‑off.',
    fx: { drive: 0.5, reverb: 0.3, delay: 0.16, chorus: 0.18, eqLow: 3, eqMid: 0, eqHigh: -2 },
  },
  {
    id: 'vintage-classic-clean',
    group: 'Vintage',
    name: 'Classic Clean',
    description: 'Bright but smooth vintage clean.',
    fx: { drive: 0.15, reverb: 0.3, delay: 0.08, chorus: 0.1, eqLow: 1, eqMid: 0, eqHigh: 2 },
  },
  // Clean
  {
    id: 'clean-pristine-clarity',
    group: 'Clean',
    name: 'Pristine Clarity',
    description: 'Hi‑fi sparkling top‑end.',
    fx: { drive: 0.05, reverb: 0.18, delay: 0.06, chorus: 0.08, eqLow: 0, eqMid: 0, eqHigh: 3 },
  },
  {
    id: 'clean-transparent-eq',
    group: 'Clean',
    name: 'Transparent EQ',
    description: 'Balanced response that stays out of the way.',
    fx: { drive: 0.05, reverb: 0.15, delay: 0.04, chorus: 0.05, eqLow: 1, eqMid: 0, eqHigh: 1 },
  },
  {
    id: 'clean-studio-quality',
    group: 'Clean',
    name: 'Studio Quality',
    description: 'Balanced, mix‑ready tone.',
    fx: { drive: 0.08, reverb: 0.2, delay: 0.05, chorus: 0.06, eqLow: 1, eqMid: 1, eqHigh: 1 },
  },
]

function App() {
  const [inputState, setInputState] = useState<'idle' | 'connecting' | 'ready'>('idle')
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(PRESETS[0]?.id ?? null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordUrl, setRecordUrl] = useState<string | null>(null)
  const [recordBlob, setRecordBlob] = useState<Blob | null>(null)
  const [recordDuration, setRecordDuration] = useState<number | null>(null)
  const [recordElapsed, setRecordElapsed] = useState(0)
  const [recordMode, setRecordMode] = useState<'idle' | 'recording' | 'review'>('idle')
  const [trimStart, setTrimStart] = useState(0)
  const [trimEnd, setTrimEnd] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const [aiInput, setAiInput] = useState('')
  const [aiMessages, setAiMessages] = useState<
    { from: 'user' | 'ai'; text: string; id: number }[]
  >([])
  const aiIdRef = useRef(0)

  const engineRef = useRef<Engine | null>(null)
  const recordStartRef = useRef<number | null>(null)

  const selectedPreset = useMemo(
    () => PRESETS.find((p) => p.id === selectedPresetId) ?? PRESETS[0],
    [selectedPresetId]
  )

  const groupedPresets = useMemo(() => {
    const byGroup: Record<string, Preset[]> = {}
    for (const p of PRESETS) {
      if (!byGroup[p.group]) byGroup[p.group] = []
      byGroup[p.group].push(p)
    }
    return byGroup
  }, [])

  const statusText = useMemo(() => {
    if (inputState === 'idle') return 'Input not connected'
    if (inputState === 'connecting') return 'Waiting for microphone / interface…'
    return 'Input ready'
  }, [inputState])

  async function ensureEngine() {
    if (!engineRef.current) {
      engineRef.current = createLiveEngine()
    }
    return engineRef.current
  }

  async function onConnectClick() {
    try {
      setError(null)
      setInputState('connecting')
      const engine = await ensureEngine()
      await Tone.start()
      await engine.ensureInput()
      if (selectedPreset) {
        engine.applyPreset(selectedPreset.fx)
      }
      setInputState('ready')
    } catch (e) {
      setInputState('idle')
      setError(
        e instanceof Error
          ? e.message
          : 'Could not access your audio input. Check browser permissions.'
      )
    }
  }

  async function onPresetClick(preset: Preset) {
    setSelectedPresetId(preset.id)
    try {
      const engine = await ensureEngine()
      engine.applyPreset(preset.fx)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error applying preset')
    }
  }

  async function onToggleRecord() {
    const engine = await ensureEngine()
    if (!isRecording) {
      setError(null)
      setRecordUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      setRecordBlob(null)
      setRecordDuration(null)
      setTrimStart(0)
      setTrimEnd(0)
      setRecordElapsed(0)
      setRecordMode('recording')
      try {
        recordStartRef.current = null
        engine.startRecording((blob, durationSec, url) => {
          setIsRecording(false)
          setRecordBlob(blob)
          setRecordDuration(durationSec)
          setTrimStart(0)
          setTrimEnd(durationSec)
          setIsRecording(false)
          setRecordUrl(url)
          setRecordElapsed(durationSec)
          setRecordMode('review')
        })
        // recordStartRef will be set by the engine when audio actually begins
        setIsRecording(true)
      } catch (e) {
        setIsRecording(false)
        setError(e instanceof Error ? e.message : 'Error starting recording')
      }
    } else {
      engine.stopRecording()
      setIsRecording(false)
      setRecordMode('review')
    }
  }

  // Update live recording timer
  useEffect(() => {
    if (!isRecording) return
    const id = window.setInterval(() => {
      setRecordElapsed((prev) => prev + 0.1)
    }, 120)
    return () => window.clearInterval(id)
  }, [isRecording, recordElapsed])

  function formatTime(sec: number) {
    const clamped = Math.max(0, sec)
    const m = Math.floor(clamped / 60)
    const s = Math.floor(clamped % 60)
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  async function handleExportTrimmed() {
    if (!recordBlob || recordDuration == null) return
    try {
      const start = Math.max(0, Math.min(trimStart, recordDuration - 0.01))
      const end = Math.max(start + 0.01, Math.min(trimEnd, recordDuration))
      const trimmed = await trimAudioBlob(recordBlob, start, end)
      const url = URL.createObjectURL(trimmed)
      const link = document.createElement('a')
      link.href = url
      link.download = 'echoassist-recording-trimmed.wav'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error trimming audio')
    }
  }

  async function onSendAi() {
    const text = aiInput.trim()
    if (!text) return
    const id = ++aiIdRef.current
    setAiMessages((msgs) => [...msgs, { from: 'user', text, id }])
    setAiInput('')

    const lower = text.toLowerCase()
    let targetGroup: Preset['group'] = 'Clean'
    if (/(heavy|distort|shred|metal|aggressive|crunch)/.test(lower)) {
      targetGroup = 'Heavy'
    } else if (/(ambient|spacey|reverb|delay|wash|pad|ethereal)/.test(lower)) {
      targetGroup = 'Ambient'
    } else if (/(vintage|tube|tape|old|classic)/.test(lower)) {
      targetGroup = 'Vintage'
    } else if (/(clean|pristine|clarity|transparent|studio)/.test(lower)) {
      targetGroup = 'Clean'
    }

    const candidates = PRESETS.filter((p) => p.group === targetGroup)
    const choice =
      candidates.find((p) => lower.includes(p.name.toLowerCase().split(' ')[0])) ??
      candidates[0] ??
      PRESETS[0]

    if (choice) {
      await onPresetClick(choice)
      const aiId = ++aiIdRef.current
      setAiMessages((msgs) => [
        ...msgs,
        {
          from: 'ai',
          id: aiId,
          text: `Set preset to ${choice.group} · ${choice.name} — ${choice.description}`,
        },
      ])
    }
  }

  return (
    <div className="min-h-full text-slate-100">
      <div className="mx-auto flex max-w-[1200px] flex-col px-4 py-4 sm:px-6 sm:py-6">
        {/* Top bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-3.5 w-3.5 rotate-45 rounded-sm bg-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.45)]" />
            <div className="text-lg tracking-[0.25em] text-slate-200">
              ECHOASSIST
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onConnectClick}
              className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-100 backdrop-blur hover:bg-cyan-400/20"
            >
              {inputState === 'ready' ? 'Reconnect Input' : 'Connect Instrument'}
            </button>

            <button
              type="button"
              onClick={onToggleRecord}
              disabled={inputState !== 'ready'}
              className={[
                'rounded-xl border px-4 py-2 text-xs tracking-[0.3em] backdrop-blur',
                isRecording
                  ? 'border-rose-400/60 bg-rose-400/20 text-rose-100'
                  : 'border-rose-400/40 bg-rose-400/10 text-rose-200',
                inputState !== 'ready' ? 'opacity-50' : '',
              ].join(' ')}
              title="Record your instrument through the FX chain"
            >
              {isRecording ? 'STOP REC' : 'REC'}
            </button>

            <button
              type="button"
              disabled={!recordUrl}
              onClick={() => {
                if (!recordUrl) return
                const link = document.createElement('a')
                link.href = recordUrl
                link.download = 'echoassist-recording.webm'
                link.click()
              }}
              className={[
                'rounded-xl border px-4 py-2 text-xs tracking-[0.3em] text-slate-200 backdrop-blur',
                recordUrl
                  ? 'border-cyan-400/40 bg-cyan-400/10 hover:bg-cyan-400/15'
                  : 'border-white/10 bg-white/5 opacity-50',
              ].join(' ')}
            >
              EXPORT
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div
              className={[
                'rounded-full border px-3 py-1 text-xs',
                inputState === 'ready'
                  ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                  : inputState === 'connecting'
                    ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                    : 'border-slate-500/40 bg-slate-500/10 text-slate-200',
              ].join(' ')}
              title={error ?? undefined}
            >
              {statusText}
            </div>
          </div>
        </div>

        {/* Recording strip */}
        {recordMode !== 'idle' || recordBlob ? (
          <div className="mt-4 rounded-2xl border border-rose-400/40 bg-black/30 p-4 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                <div className="text-xs tracking-[0.3em] text-rose-100">
                  {recordMode === 'recording' ? 'RECORDING' : 'TAKE READY'}
                </div>
              </div>
              <div className="text-lg font-semibold tracking-[0.25em] text-rose-50">
                {formatTime(
                  recordMode === 'recording'
                    ? recordElapsed
                    : recordDuration ?? recordElapsed
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {recordMode === 'recording' ? (
                  <>
                    <button
                      type="button"
                      onClick={onToggleRecord}
                      className="rounded-full border border-rose-400/70 bg-rose-500/30 px-4 py-1.5 text-[11px] tracking-[0.25em] text-rose-50 hover:bg-rose-500/45"
                    >
                      STOP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const engine = engineRef.current
                        engine?.stopRecording()
                        setIsRecording(false)
                        setRecordBlob(null)
                        setRecordUrl(null)
                        setRecordDuration(null)
                        setRecordElapsed(0)
                        setTrimStart(0)
                        setTrimEnd(0)
                        setRecordMode('idle')
                      }}
                      className="rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-[11px] tracking-[0.25em] text-slate-200 hover:bg-white/10"
                    >
                      CANCEL
                    </button>
                  </>
                ) : recordBlob && recordDuration ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (!recordUrl) return
                        const audio = new Audio(recordUrl)
                        audio.play()
                      }}
                      className="rounded-full border border-emerald-400/60 bg-emerald-500/20 px-4 py-1.5 text-[11px] tracking-[0.25em] text-emerald-50 hover:bg-emerald-500/30"
                    >
                      PLAY
                    </button>
                    <button
                      type="button"
                      onClick={handleExportTrimmed}
                      className="rounded-full border border-cyan-400/60 bg-cyan-500/20 px-4 py-1.5 text-[11px] tracking-[0.25em] text-cyan-50 hover:bg-cyan-500/30"
                    >
                      EXPORT TRIMMED
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordMode('idle')
                      }}
                      className="rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-[11px] tracking-[0.25em] text-slate-200 hover:bg-white/10"
                    >
                      HIDE
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {recordBlob && recordDuration && recordMode === 'review' ? (
              <div className="mt-3">
                <div className="text-[11px] text-slate-400">
                  START · {formatTime(trimStart)} / END · {formatTime(trimEnd)}
                </div>
                <div className="mt-2 space-y-2">
                  <input
                    type="range"
                    min={0}
                    max={recordDuration}
                    step={0.05}
                    value={trimStart}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      setTrimStart(Math.min(v, trimEnd - 0.05))
                    }}
                    className="w-full accent-cyan-400"
                  />
                  <input
                    type="range"
                    min={0}
                    max={recordDuration}
                    step={0.05}
                    value={trimEnd}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      setTrimEnd(Math.max(v, trimStart + 0.05))
                    }}
                    className="w-full accent-rose-400"
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Main split */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Presets */}
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-0.5 w-6 rounded-full bg-cyan-400/80" />
                <div className="text-xs tracking-[0.35em] text-slate-300">
                  PRESETS
                </div>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-400">
              Plug in your electric guitar, bass, or keys, choose a vibe, then record.
            </div>

            <div className="mt-6 space-y-5">
              {(['Heavy', 'Ambient', 'Vintage', 'Clean'] as const).map((group) => {
                const list = groupedPresets[group]
                if (!list || list.length === 0) return null
                return (
                  <div key={group}>
                    <div className="text-[11px] font-semibold tracking-[0.3em] text-slate-400">
                      {group.toUpperCase()}
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {list.map((p) => {
                        const active = p.id === selectedPreset?.id
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onPresetClick(p)}
                            className={[
                              'flex flex-col items-start rounded-2xl border px-4 py-3 text-left backdrop-blur transition',
                              active
                                ? 'border-cyan-400/40 bg-cyan-400/15'
                                : 'border-white/10 bg-white/5 hover:bg-white/10',
                            ].join(' ')}
                          >
                            <div className="text-sm text-slate-100">{p.name}</div>
                            <div className="mt-1 text-[11px] text-slate-400">
                              {p.description}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Help / Details + AI */}
          <div className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="h-0.5 w-6 rounded-full bg-cyan-400/80" />
              <div className="text-xs tracking-[0.35em] text-slate-300">
                CURRENT SOUND
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-sm text-slate-100">
                {selectedPreset?.group} · {selectedPreset?.name}
              </div>
              <div className="mt-1 text-xs text-slate-400">{selectedPreset?.description}</div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                <FxPill label="Drive" value={selectedPreset?.fx.drive} />
                <FxPill label="Reverb" value={selectedPreset?.fx.reverb} />
                <FxPill label="Delay" value={selectedPreset?.fx.delay} />
                <FxPill label="Chorus" value={selectedPreset?.fx.chorus} />
                <FxPill label="EQ Low" value={selectedPreset?.fx.eqLow} />
                <FxPill label="EQ Mid" value={selectedPreset?.fx.eqMid} />
                <FxPill label="EQ High" value={selectedPreset?.fx.eqHigh} />
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-black/20 p-4 text-xs text-slate-300">
              <div className="font-semibold tracking-[0.2em] text-slate-400">
                HOW TO USE
              </div>
              <ol className="mt-3 space-y-2 list-decimal pl-4">
                <li>Connect your audio interface and select it as input in the browser prompt.</li>
                <li>Click <span className="font-semibold">Connect Instrument</span>.</li>
                <li>Choose a preset from <span className="font-semibold">Heavy / Ambient / Vintage / Clean</span>.</li>
                <li>Hit <span className="font-semibold">REC</span> to record, then hit it again to stop.</li>
                <li>Use <span className="font-semibold">EXPORT</span> to download your take.</li>
              </ol>
            </div>

            {recordUrl ? (
              <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs text-emerald-100">
                Recording ready. Use the EXPORT button in the top bar or the trimmed export in the recording view.
              </div>
            ) : null}

            {error ? (
              <div className="mt-3 text-xs text-rose-200/90">Error: {error}</div>
            ) : null}

            {/* AI Engineer */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-4">
              <div className="flex items-center gap-3">
                <div className="h-0.5 w-6 rounded-full bg-cyan-400/80" />
                <div className="text-xs tracking-[0.35em] text-slate-300">
                  AI ENGINEER
                </div>
              </div>

              <div className="mt-3 max-h-40 space-y-2 overflow-y-auto text-xs">
                {aiMessages.length === 0 ? (
                  <div className="text-slate-500">
                    Ask for a tone, e.g. “heavy fuzzy rock”, “ambient spacey wash”, or “vintage clean”.
                  </div>
                ) : (
                  aiMessages.map((m) => (
                    <div
                      key={m.id}
                      className={[
                        'rounded-xl px-3 py-2',
                        m.from === 'user'
                          ? 'ml-auto max-w-[85%] bg-cyan-500/20 text-cyan-50'
                          : 'mr-auto max-w-[85%] bg-white/5 text-slate-100',
                      ].join(' ')}
                    >
                      {m.text}
                    </div>
                  ))
                )}
              </div>

              <div className="mt-3 flex items-end gap-2">
                <textarea
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  rows={2}
                  className="flex-1 resize-none rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-100 outline-none placeholder:text-slate-500"
                  placeholder="Describe the tone you want…"
                />
                <button
                  type="button"
                  onClick={onSendAi}
                  className="h-9 w-9 rounded-xl border border-cyan-400/40 bg-cyan-400/20 text-cyan-50 hover:bg-cyan-400/30"
                >
                  ⮕
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App

function FxPill({ label, value }: { label: string; value: number | undefined }) {
  if (value === undefined) return null
  const display =
    label.startsWith('EQ') ? `${value >= 0 ? '+' : ''}${value.toFixed(1)} dB` : `${Math.round(value * 100)}%`
  return (
    <div className="flex items-center justify-between rounded-full border border-white/10 bg-white/5 px-3 py-1">
      <span>{label}</span>
      <span className="text-slate-100">{display}</span>
    </div>
  )
}

type Engine = {
  ensureInput: () => Promise<void>
  applyPreset: (fx: FxSettings) => void
  startRecording: (onStop: (blob: Blob, durationSec: number, url: string) => void) => void
  stopRecording: () => void
}

function createLiveEngine(): Engine {
  const input = new Tone.UserMedia()
  const inputGain = new Tone.Gain(1)
  const distortion = new Tone.Distortion(0)
  const chorus = new Tone.Chorus({ frequency: 1.5, delayTime: 4, depth: 0.4, wet: 0 }).start()
  const delay = new Tone.FeedbackDelay({ delayTime: '8n', feedback: 0.35, wet: 0.1 })
  const reverb = new Tone.Reverb({ decay: 4.5, wet: 0.2 })
  const eq = new Tone.EQ3(0, 0, 0)
  const outputGain = new Tone.Gain(0.9)

  // Connect to speakers and to a MediaStreamDestination for recording.
  const raw = Tone.getContext().rawContext as AudioContext
  const mediaDest = raw.createMediaStreamDestination()
  outputGain.connect(Tone.Destination)
  outputGain.connect(mediaDest)

  input.chain(inputGain, distortion, chorus, delay, reverb, eq, outputGain)

  let recorder: MediaRecorder | null = null
  let chunks: BlobPart[] = []
  let lastUrl: string | null = null

  async function ensureInput() {
    if (input.state !== 'started') {
      await input.open()
    }
  }

  function applyPreset(fx: FxSettings) {
    distortion.distortion = fx.drive
    reverb.wet.value = fx.reverb
    delay.wet.value = fx.delay
    chorus.wet.value = fx.chorus
    eq.low.value = fx.eqLow
    eq.mid.value = fx.eqMid
    eq.high.value = fx.eqHigh
  }

  function startRecording(onStop: (blob: Blob, durationSec: number, url: string) => void) {
    if (recorder && recorder.state === 'recording') return

    chunks = []
    const mediaRecorder = new MediaRecorder(mediaDest.stream)
    recorder = mediaRecorder

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data)
      }
    }

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm' })
      const elapsed = blob.size > 0 ? blob.size / (mediaDest.stream.getAudioTracks().length || 1) : 0
      if (lastUrl) URL.revokeObjectURL(lastUrl)
      lastUrl = URL.createObjectURL(blob)
      onStop(blob, elapsed, lastUrl)
    }

    mediaRecorder.start()
  }

  function stopRecording() {
    if (recorder && recorder.state === 'recording') {
      recorder.stop()
    }
  }

  return {
    ensureInput,
    applyPreset,
    startRecording,
    stopRecording,
  }
}

async function trimAudioBlob(blob: Blob, startSec: number, endSec: number): Promise<Blob> {
  const arrayBuffer = await blob.arrayBuffer()
  const ctx = new AudioContext()
  const buffer = await ctx.decodeAudioData(arrayBuffer.slice(0))

  const start = Math.max(0, Math.min(startSec, buffer.duration - 0.01))
  const end = Math.max(start + 0.01, Math.min(endSec, buffer.duration))

  const sampleRate = buffer.sampleRate
  const startSample = Math.floor(start * sampleRate)
  const endSample = Math.floor(end * sampleRate)
  const length = endSample - startSample

  const trimmed = ctx.createBuffer(buffer.numberOfChannels, length, sampleRate)
  for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
    const src = buffer.getChannelData(ch)
    const dst = trimmed.getChannelData(ch)
    dst.set(src.subarray(startSample, endSample))
  }

  return encodeWav(trimmed)
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const format = 1 // PCM
  const bitDepth = 16

  const samples = buffer.length * numChannels
  const blockAlign = (numChannels * bitDepth) / 8
  const byteRate = sampleRate * blockAlign
  const dataSize = samples * (bitDepth / 8)
  const bufferSize = 44 + dataSize
  const arrayBuffer = new ArrayBuffer(bufferSize)
  const view = new DataView(arrayBuffer)

  let offset = 0

  function writeString(str: string) {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
    offset += str.length
  }

  function writeUint32(value: number) {
    view.setUint32(offset, value, true)
    offset += 4
  }

  function writeUint16(value: number) {
    view.setUint16(offset, value, true)
    offset += 2
  }

  // RIFF header
  writeString('RIFF')
  writeUint32(36 + dataSize)
  writeString('WAVE')

  // fmt chunk
  writeString('fmt ')
  writeUint32(16)
  writeUint16(format)
  writeUint16(numChannels)
  writeUint32(sampleRate)
  writeUint32(byteRate)
  writeUint16(blockAlign)
  writeUint16(bitDepth)

  // data chunk
  writeString('data')
  writeUint32(dataSize)

  const channelData: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch += 1) {
    channelData.push(buffer.getChannelData(ch))
  }

  let sampleIndex = 0
  while (sampleIndex < buffer.length) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = channelData[ch][sampleIndex]
      const s = Math.max(-1, Math.min(1, sample))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
    sampleIndex += 1
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}
