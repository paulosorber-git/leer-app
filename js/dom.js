// Alles wat een ouder of kind intypt gaat via esc() de pagina in.
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => MAP[c]);

export const reducedMotion = () => !!(self.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
