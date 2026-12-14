import { describe, expect, it } from 'vitest'
import { creerStockage, exporter, importer, nomFichierExport } from '../../src/donnees/stockage'

/** Faux Storage en mémoire (pas de localStorage dans Node). */
function fauxStorage(initial: Record<string, string> = {}) {
  const m = new Map<string, string>(Object.entries(initial))
  return {
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    contenu: () => Object.fromEntries(m),
  }
}

const profil = { prenom: 'Zoé', classe: 'cm2', reglages: { son: true, voix: true, moinsAnimations: false } }
const partieCM2 = {
  cotis: 120,
  achats: ['maison-1'],
  bacoti: { taille: 2, styles: ['neon'] },
  progression: { 'fractions:feu': { meilleureNote: 17, valide: true } },
}
const partieCP = { cotis: 0, achats: [], bacoti: { taille: 1, styles: [] }, progression: {} }

function stockageRempli() {
  const s = fauxStorage()
  const st = creerStockage(s)
  st.ecrireProfil(profil as never)
  st.ecrirePartie('cm2', partieCM2 as never)
  return s
}

describe('profil', () => {
  it('est vide au premier lancement', () => {
    const st = creerStockage(fauxStorage())
    const p = st.lireProfil()
    expect(p === null || p === undefined || !(p as { prenom?: string }).prenom).toBe(true)
  })

  it('se relit tel qu’il a été écrit', () => {
    const st = creerStockage(fauxStorage())
    st.ecrireProfil(profil as never)
    expect(st.lireProfil()).toMatchObject(profil)
  })
})

describe('une partie par classe', () => {
  it('cm2 puis cp : le cp démarre à 0 Cotis, CM2 retrouve solde et progression', () => {
    const st = creerStockage(fauxStorage())
    st.ecrirePartie('cm2', partieCM2 as never)
    const cp = st.lirePartie('cp') as { cotis?: number } | null
    expect(cp?.cotis ?? 0).toBe(0)
    st.ecrirePartie('cp', partieCP as never)
    expect((st.lirePartie('cp') as { cotis: number }).cotis).toBe(0)
    expect(st.lirePartie('cm2')).toMatchObject(partieCM2)
  })

  it('gagner des Cotis en CP ne change pas le solde CM2', () => {
    const st = creerStockage(fauxStorage())
    st.ecrirePartie('cm2', partieCM2 as never)
    st.ecrirePartie('cp', { ...partieCP, cotis: 15 } as never)
    expect((st.lirePartie('cm2') as { cotis: number }).cotis).toBe(120)
    expect((st.lirePartie('cp') as { cotis: number }).cotis).toBe(15)
  })
})

describe('export / import', () => {
  it('aller-retour : un stockage vide retrouve les mêmes données', () => {
    const source = stockageRempli()
    creerStockage(source).ecrirePartie('cp', partieCP as never)
    const texte = exporter(source)
    const cible = fauxStorage()
    expect(importer(cible, texte)).toEqual({ ok: true })
    expect(cible.contenu()).toEqual(source.contenu())
    const st = creerStockage(cible)
    expect(st.lireProfil()).toMatchObject(profil)
    expect(st.lirePartie('cm2')).toMatchObject(partieCM2)
  })

  it('import refusé et stockage intact pour un texte abîmé', () => {
    const cible = stockageRempli()
    const avant = cible.contenu()
    const r = importer(cible, '{"bacoti.profil": {pas du json')
    expect(r.ok).toBe(false)
    expect((r as { raison: string }).raison.length).toBeGreaterThan(0)
    expect(cible.contenu()).toEqual(avant)
  })

  it('import refusé pour un texte qui n’est pas du JSON bacoti', () => {
    const cible = stockageRempli()
    const avant = cible.contenu()
    for (const t of ['', 'bonjour', '[]', 'null', '42']) {
      const r = importer(cible, t)
      expect(r.ok, t).toBe(false)
    }
    expect(cible.contenu()).toEqual(avant)
  })

  it('import refusé pour un fichier sans version, stockage intact', () => {
    const texte = exporter(stockageRempli()).replace(/(\\?")version(\\?")/g, '$1sansVersion$2')
    expect(texte).not.toMatch(/"version"/)
    const cible = stockageRempli()
    creerStockage(cible).ecrirePartie('cp', partieCP as never)
    const avant = cible.contenu()
    const r = importer(cible, texte)
    expect(r.ok).toBe(false)
    expect((r as { raison: string }).raison.length).toBeGreaterThan(0)
    expect(cible.contenu()).toEqual(avant)
  })

  it('import refusé pour une version future, stockage intact', () => {
    const texte = exporter(stockageRempli()).replace(/(\\?"version\\?"\s*:\s*)\d+/g, '$1999')
    expect(texte).toMatch(/999/)
    const cible = fauxStorage({ 'bacoti.profil': JSON.stringify({ version: 1, prenom: 'Léa', classe: 'CE1' }) })
    const avant = cible.contenu()
    const r = importer(cible, texte)
    expect(r.ok).toBe(false)
    expect((r as { raison: string }).raison.length).toBeGreaterThan(0)
    expect(cible.contenu()).toEqual(avant)
  })
})

describe('donnée illisible', () => {
  it('JSON cassé sous bacoti.profil : pas de plantage, texte d’origine conservé', () => {
    const casse = '{"prenom":"Zoé","classe":'
    const s = fauxStorage({ 'bacoti.profil': casse })
    const st = creerStockage(s)
    expect(() => st.lireProfil()).not.toThrow()
    expect(() => st.ecrireProfil(profil as never)).not.toThrow()
    expect(Object.values(s.contenu()).some((v) => v.includes(casse))).toBe(true)
  })

  it('JSON cassé sous une partie : pas de plantage, texte conservé', () => {
    const casse = '{"cotis": 12'
    const s = fauxStorage({ 'bacoti.niveau.cm2': casse })
    const st = creerStockage(s)
    expect(() => st.lirePartie('cm2')).not.toThrow()
    expect(Object.values(s.contenu()).some((v) => v.includes(casse))).toBe(true)
  })
})

describe('nom du fichier d’export', () => {
  it('bacoti-<prénom>-<AAAA-MM-JJ>.json', () => {
    expect(nomFichierExport('Zoé', new Date(2026, 11, 14, 12, 0, 0))).toBe('bacoti-Zoé-2026-12-14.json')
  })
})
