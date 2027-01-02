// ═══════════════════════════════════════════════════════════════════════════
//  Sous-titres du flux (CEA-608/708), quand la chaîne en envoie.
//
//  Twitch laisse ceux de la chaîne dans la vidéo (données « GA94 » de
//  l'image, dans toutes les qualités ; mesuré le 02/01/2027) et ne les
//  déclare pas dans sa liste maîtresse. hls.js les lit et en fait des pistes
//  de texte « captions » de l'élément vidéo, à la première ligne reçue. Les
//  segments passent tels quels par nos relais : rien ne s'y perd.
//
//  Les pistes restent « hidden » : le texte est dessiné ici (.p-cc), sur fond
//  sombre, au-dessus des commandes et en plein écran (celui de la page). En
//  plein écran natif de l'iPhone, c'est la piste elle-même qui s'affiche.
//  Safari en HLS natif donne ses propres pistes.
// ═══════════════════════════════════════════════════════════════════════════

import { lang, t } from './i18n.js'
import { esc, icon } from './util.js'

/** Réglages de hls.js : ses « English » et « Spanish » par défaut ne disent
 *  rien de la vraie langue des canaux CEA-608 (souvent celle de la chaîne). */
export const CAPTION_CONFIG = {
  enableCEA708Captions: true,
  captionsTextTrack1Label: 'CC1', captionsTextTrack1LanguageCode: '',
  captionsTextTrack2Label: 'CC2', captionsTextTrack2LanguageCode: '',
  captionsTextTrack3Label: 'CC3', captionsTextTrack3LanguageCode: '',
  captionsTextTrack4Label: 'CC4', captionsTextTrack4LanguageCode: '',
}

const isCaption = (tr) => Boolean(tr) && (tr.kind === 'captions' || tr.kind === 'subtitles')
/** Piste créée par hls.js (il y note le canal : textTrack1…4). */
const fromHls = (tr) => [1, 2, 3, 4].some((n) => tr[`textTrack${n}`])
/** Ce qui est retenu du choix (prefs.captions) : la langue, sinon le nom. */
export const captionKey = (tr) => String(tr.language || tr.label || 'CC')

/** Nom d'une piste dans le menu : sa langue si elle la déclare, sinon son
 *  nom (« CC1 »). */
export function captionName(tr) {
  if (tr.language) {
    try {
      const n = new Intl.DisplayNames([lang()], { type: 'language' }).of(tr.language)
      if (n) return n.charAt(0).toLocaleUpperCase(lang()) + n.slice(1)
    } catch { /* code de langue inconnu */ }
  }
  return tr.label || 'CC'
}

/** Texte d'une ligne : sans balises WebVTT éventuelles. */
const cueText = (cue) => String(cue?.text ?? '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()

export class Captions {
  /** `player` : le lecteur (player.js) — video, root, hls, o.prefs. */
  constructor(player) {
    this.p = player
    this.video = player.video
    this.el = document.createElement('div')
    this.el.className = 'p-cc'
    this.el.hidden = true
    this.video.after(this.el)
    /** Pistes qui ont reçu du texte depuis le début de la vidéo. */
    this.seen = new Set()
    /** Piste affichée, ou null. */
    this.current = null
    this.nativeFull = false
    const tracks = this.video.textTracks
    tracks?.addEventListener?.('addtrack', (e) => this.adopt(e.track))
    for (const tr of tracks ?? []) this.adopt(tr)
    this.video.addEventListener('webkitbeginfullscreen', () => this.setNativeFull(true))
    this.video.addEventListener('webkitendfullscreen', () => this.setNativeFull(false))
    // hls.js remet parfois les pistes à « disabled » : plus de texte.
    this.video.addEventListener('timeupdate', () => {
      if (this.current?.mode === 'disabled') this.current.mode = this.mode()
    })
  }

  adopt(tr) {
    if (!isCaption(tr) || tr.tuCaptions) return
    tr.tuCaptions = true
    tr.addEventListener('cuechange', () => this.onCue(tr))
  }

  onCue(tr) {
    if (!this.seen.has(tr)) {
      this.seen.add(tr)
      // Choix retenu (une autre vidéo, une autre fois) : repris tout seul.
      const want = this.p.o.prefs.captions
      if (!this.current && want && captionKey(tr) === want) this.select(tr, false)
    }
    if (tr === this.current) this.paint()
  }

  /** Nouvelle vidéo : plus rien d'affiché, les pistes de la précédente
   *  oubliées (hls.js les garde, vidées). Le choix retenu reste. */
  reset() {
    this.seen = new Set()
    this.current = null
    this.paint()
  }

  /** Pistes proposées : celles de hls.js qui ont du texte pour cette vidéo,
   *  et en HLS natif celles que donne Safari. */
  available() {
    const usesHls = Boolean(this.p.hls)
    return [...(this.video.textTracks ?? [])].filter((tr) => isCaption(tr)
      && (tr === this.current || (fromHls(tr) ? this.seen.has(tr) || tr.cues?.length > 0 : !usesHls)))
  }

  mode() { return this.nativeFull ? 'showing' : 'hidden' }

  /** Piste à afficher (null : désactivés). `save` : choix retenu. */
  select(tr, save = true) {
    this.current = tr ?? null
    for (const x of this.video.textTracks ?? []) {
      if (!isCaption(x)) continue
      // Celles de hls.js restent « hidden » : on voit ainsi quand elles reçoivent du texte.
      const mode = x === this.current ? this.mode() : fromHls(x) ? 'hidden' : 'disabled'
      if (x.mode !== mode) x.mode = mode
    }
    if (save) {
      this.p.o.prefs.captions = this.current ? captionKey(this.current) : null
      this.p.o.savePrefs?.()
    }
    this.paint()
  }

  /** Choix du menu : « off » ou la clé d'une piste. */
  choose(key) {
    this.select(key === 'off' ? null : this.available().find((tr) => captionKey(tr) === key) ?? null)
  }

  setNativeFull(on) {
    this.nativeFull = on
    if (this.current) this.current.mode = this.mode()
    this.paint()
  }

  /** Section « Sous-titres » du menu ⚙ : vide sans piste. */
  menuHtml() {
    const list = this.available()
    if (!list.length) return ''
    const keys = new Set()
    const rows = [['off', t('captions_off'), !this.current]]
    for (const tr of list) {
      const k = captionKey(tr)
      if (keys.has(k)) continue
      keys.add(k)
      rows.push([k, captionName(tr), tr === this.current])
    }
    return `<div class="p-menu-title">${esc(t('captions'))}</div>`
      + rows.map(([k, label, on]) => `<button type="button" data-cc="${esc(k)}" class="${on ? 'on' : ''}"><span>${esc(label)}</span>${on ? icon('check', 16) : ''}</button>`).join('')
  }

  /** Lignes affichées de la piste choisie, de haut en bas. */
  paint() {
    const tr = this.current
    const cues = tr && !this.nativeFull && tr.mode !== 'disabled' ? [...(tr.activeCues ?? [])] : []
    cues.sort((a, b) => (Number.isFinite(a.line) ? a.line : 0) - (Number.isFinite(b.line) ? b.line : 0))
    const lines = cues.flatMap((c) => cueText(c).split('\n')).map((l) => l.trim()).filter(Boolean)
    const text = lines.join('\n')
    if (text !== this.shown) {
      this.shown = text
      this.el.replaceChildren(...lines.map((l) => {
        const s = document.createElement('span')
        s.textContent = l
        return s
      }))
    }
    this.el.hidden = !text
    // Taille suivant l'image (5 % de sa hauteur), comme à la télé : lisible
    // en plein écran sans couvrir un petit lecteur.
    if (text) this.el.style.setProperty('--cc-size', `${Math.round(Math.min(40, Math.max(13, this.p.video.clientHeight * 0.05)))}px`)
  }
}
