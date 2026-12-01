export default function handler(_req, res) {
  res.status(200).json({ ok: true, service: 'adult-live-streaming-mvp', timestamp: new Date().toISOString() });
}
