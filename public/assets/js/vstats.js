// ═══════════════════════════════════════════════════════════════════════════
//  Statistiques vidéo (menu ⚙ du lecteur), comme celles de Twitch : un petit
//  panneau par-dessus l'image, relu chaque seconde, fermé d'un clic. Directs
//  et VODs, plein écran compris (il est dans le lecteur).
// ═══════════════════════════════════════════════════════════════════════════

import { proxyBaseOf } from './api.js'
import { lang, sourceName, t } from './i18n.js'
import { esc, icon } from './util.js'

/** Derniers segments pris pour le débit de la qualité qui joue. */
const FRAGS_KEPT = 6

const CODEC_NAMES = [
  [/^(avc1|avc3)\b/i, 'H.264'], [/^(hvc1|hev1)\b/i, 'HEVC'], [/^av01\b/i, 'AV1'], [/^vp0?9\b/i, 'VP9'],
  [/^mp4a\b/i, 'AAC'], [/^opus\b/i, 'Opus'], [/^(ac-3|ec-3)\b/i, 'Dolby Digital'],
]

/** « H.264 (avc1.64002a) » ; vide sans codec. */
export function codecLabel(codec) {
  const c = String(codec || '').trim()
  if (!c) return ''
  const name = CODEC_NAMES.find(([re]) => re.test(c))?.[1]
  return name ? `${name} (${c})` : c
}

export class VideoStats {
  /** `player` : le lecteur (player.js). */
  constructor(player) {
    this.p = player
    this.el = document.createElement('div')
    this.el.className = 'p-stats'
    this.el.hidden = true
    this.el.setAttribute('role', 'dialog')
    player.el.menu.before(this.el)
    // Un clic le ferme ; l'image, elle, ne reçoit rien (pause, commandes,
    // appui long en 2×, plein écran au double clic).
    for (const type of ['pointerdown', 'dblclick', 'contextmenu']) this.el.addEventListener(type, (e) => e.stopPropagation())
    this.el.addEventListener('click', (e) => { e.stopPropagation(); this.close() })
    this.frags = []
    this.codecs = {}
    this.timer = 0
    this.last = null
  }

  /** Nouvelle instance de hls.js : débit réel de chaque segment de l'image,
   *  codecs lus dans les segments (une qualité fixe n'a pas la liste maîtresse
   *  qui les déclare). */
  watch(Hls, hls) {
    this.frags = []
    this.codecs = {}
    hls.on(Hls.Events.FRAG_LOADED, (_e, d) => {
      const f = d?.frag
      if (!f || (f.type && f.type !== 'main') || !(f.duration > 0)) return
      const bytes = f.stats?.total || f.stats?.loaded || d?.payload?.byteLength || 0
      if (!bytes) return
      this.frags.push({ bytes, dur: f.duration })
      if (this.frags.length > FRAGS_KEPT) this.frags.shift()
    })
    hls.on(Hls.Events.FRAG_PARSING_INIT_SEGMENT, (_e, d) => {
      const tracks = d?.tracks ?? {}
      for (const k of ['video', 'audio', 'audiovideo']) if (tracks[k]?.codec) this.codecs[k] = tracks[k].codec
    })
  }

  get open() { return !this.el.hidden }

  toggle() { if (this.open) this.close(); else this.show() }

  show() {
    this.el.hidden = false
    this.last = null
    this.paint()
    clearInterval(this.timer)
    this.timer = setInterval(() => this.paint(), 1000)
  }

  close() {
    this.el.hidden = true
    clearInterval(this.timer)
    this.timer = 0
  }

  /** Débit de la qualité qui joue (b/s) : mesuré sur ses derniers segments,
   *  sinon celui qu'annonce la liste maîtresse. */
  bitrate(level) {
    const bytes = this.frags.reduce((n, f) => n + f.bytes, 0)
    const dur = this.frags.reduce((n, f) => n + f.dur, 0)
    if (bytes > 0 && dur > 0) return (bytes * 8) / dur
    return level?.bitrate || this.p.variants?.[this.p.quality]?.bw || 0
  }

  codecsText(level) {
    const video = this.codecs.video || level?.videoCodec || ''
    const audio = this.codecs.audio || level?.audioCodec || ''
    // Une seule piste (segments fMP4 des VODs en HEVC) : « mp4a…,hev1… »,
    // remis vidéo d'abord.
    const both = String(this.codecs.audiovideo || '').split(',').map((c) => c.trim()).filter(Boolean)
    const isAudio = (c) => /^(mp4a|opus|ac-3|ec-3)\b/i.test(c)
    const list = video || audio ? [video, audio] : [...both.filter((c) => !isAudio(c)), ...both.filter(isAudio)]
    return list.map(codecLabel).filter(Boolean).join(', ')
  }

  /** La source du direct (Moldavie, Twitch…) et qui sert la vidéo : le
   *  relais ou le Worker, sinon le serveur de Twitch. */
  sourceText() {
    const p = this.p
    const url = p.links?.[p.quality] || p.video.currentSrc || ''
    const parts = []
    if (p.kind === 'live' && p.liveSource) parts.push(sourceName(p.liveSource))
    try {
      const host = new URL(proxyBaseOf(url) || url).hostname
      if (host) parts.push(host)
    } catch { /* adresse interne (flux du compte) */ }
    return parts.join(' · ')
  }

  rows() {
    const p = this.p
    const v = p.video
    const hls = p.hls
    const level = hls?.levels?.[hls.currentLevel] ?? null
    const num = (n, o = {}) => new Intl.NumberFormat(lang(), o).format(n)
    const unit = (n, u, digits = 0) => {
      try { return num(n, { style: 'unit', unit: u, unitDisplay: 'short', minimumFractionDigits: digits, maximumFractionDigits: digits }) } catch { return num(n, { maximumFractionDigits: digits }) }
    }
    // Images par seconde : montrées sur les 3 derniers relevés (une image de
    // plus ou de moins d'un relevé à l'autre) ; à l'arrêt, celles de la qualité.
    const q = typeof v.getVideoPlaybackQuality === 'function' ? v.getVideoPlaybackQuality() : null
    const total = q?.totalVideoFrames ?? v.webkitDecodedFrameCount ?? 0
    const dropped = q?.droppedVideoFrames ?? v.webkitDroppedFrameCount ?? 0
    const now = performance.now()
    const samples = [...(this.last ?? []), { at: now, total, dropped }].slice(-4)
    const prev = samples.length > 1 ? samples[0] : null
    this.last = samples
    const shown = prev && now > prev.at && total >= prev.total ? ((total - prev.total) - Math.max(0, dropped - prev.dropped)) * 1000 / (now - prev.at) : 0
    const declared = level?.frameRate || p.variants?.[p.quality]?.fps || 0
    // À 8 % près de celles de la qualité (ou d'une cadence courante, à 5 %
    // près, quand la qualité n'en dit rien) : celles-ci, le relevé flottant
    // d'une image ou deux ; plus loin, la vidéo saccade et le chiffre le montre.
    const near = declared > 0 ? declared : [24, 25, 30, 50, 60].find((r) => Math.abs(shown - r) <= r * 0.05) ?? 0
    const fps = v.paused || shown <= 0 ? declared : near && Math.abs(shown - near) <= near * 0.08 ? near : shown
    const rate = this.bitrate(level)
    const bw = hls?.bandwidthEstimate || 0
    const lat = p.kind === 'live' ? p.liveDelay() : 0
    const none = '—'
    return [
      ['stats_resolution', v.videoWidth ? `${v.videoWidth}×${v.videoHeight}` : none],
      ['stats_fps', fps > 0 ? num(Math.round(fps)) : none],
      ['stats_codecs', this.codecsText(level) || none],
      ['stats_bitrate', rate > 0 ? unit(Math.round(rate / 1000), 'kilobit-per-second') : none],
      ['stats_bandwidth', bw > 0 ? unit(bw / 1e6, 'megabit-per-second', 1) : none],
      ['stats_buffer', unit(p.bufferState().ahead, 'second', 1)],
      ...(p.kind === 'live' ? [['stats_latency', lat > 0 ? unit(lat, 'second', 1) : none]] : []),
      ['stats_dropped', total > 0 ? `${num(dropped)} / ${num(total)} (${num(dropped / total, { style: 'percent', maximumFractionDigits: 1 })})` : none],
      ['stats_source', this.sourceText() || none],
    ]
  }

  /** Lignes écrites une fois (par langue, et direct ou VOD), puis seulement
   *  leurs valeurs : le bouton de fermeture garde le focus. */
  paint() {
    if (!this.open) return
    const rows = this.rows()
    const layout = `${lang()}|${rows.map(([k]) => k).join(',')}`
    if (layout !== this.layout) {
      this.layout = layout
      const title = t('stats_title')
      this.el.setAttribute('aria-label', title)
      this.el.innerHTML = `<div class="p-stats-head"><b>${esc(title)}</b><button type="button" class="p-stats-x" aria-label="${esc(t('close'))}">${icon('x', 14)}</button></div>`
        + `<dl>${rows.map(([k]) => `<dt>${esc(t(k))}</dt><dd></dd>`).join('')}</dl>`
    }
    const cells = this.el.querySelectorAll('dd')
    rows.forEach(([, val], i) => { if (cells[i] && cells[i].textContent !== val) cells[i].textContent = val })
  }
}
