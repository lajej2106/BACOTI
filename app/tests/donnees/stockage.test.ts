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

  it('l’export ne contient jamais la clé de transcription', () => {
    const s = fauxStorage()
    creerStockage(s).ecrireProfil({ ...profil, reglages: { ...profil.reglages, cleTranscription: 'CLE-TEST' } } as never)
    expect(exporter(s)).not.toContain('CLE-TEST')
    expect(exporter(s)).not.toContain('cleTranscription')
  })

  it('l’import garde la clé de transcription de l’appareil', () => {
    const fichier = exporter(stockageRempli())
    expect(fichier).not.toContain('cleTranscription')
    const cible = fauxStorage()
    creerStockage(cible).ecrireProfil({ ...profil, reglages: { ...profil.reglages, cleTranscription: 'CLE-TEST' } } as never)
    expect(importer(cible, fichier)).toEqual({ ok: true })
    const p = creerStockage(cible).lireProfil() as { prenom: string; reglages: { cleTranscription?: string } }
    expect(p.prenom).toBe('Zoé')
    expect(p.reglages.cleTranscription).toBe('CLE-TEST')
  })

  it('l’export ne contient pas la clé d’une copie abîmée de l’appareil', () => {
    const s = stockageRempli()
    s.setItem(
      'bacoti.abime.2026-12-14T10:00:00.000Z.bacoti.profil',
      '{"prenom":"Zoé","reglages":{"cleTranscription":"CLE-SECRETE"',
    )
    expect(exporter(s)).not.toContain('CLE-SECRETE')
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

describe('quota dépassé pendant un import', () => {
  function stockageQuota(initial: Record<string, string>, limite: number) {
    const m = new Map(Object.entries(initial))
    const taille = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0)
    return {
      m,
      get length() {
        return m.size
      },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
      setItem: (k: string, v: string) => {
        const apres = taille() - (m.has(k) ? k.length + m.get(k)!.length : 0) + k.length + String(v).length
        if (apres > limite) throw new DOMException('quota', 'QuotaExceededError')
        m.set(k, String(v))
      },
    }
  }

  /** Export d'un appareil complet, avec les copies abîmées placées AVANT le profil et les parties. */
  function fichierCopiesAvant(copies: Record<string, string>) {
    const f = JSON.parse(exporter(stockageRempli()))
    f.donnees = { ...copies, ...f.donnees }
    return JSON.stringify(f)
  }

  it('copies abîmées du fichier écrites avant les parties, quota en cours de route : état d’avant', () => {
    const copies = Object.fromEntries([0, 1, 2].map((i) => [`bacoti.abime.fichier${i}`, 'y'.repeat(50)]))
    const texte = fichierCopiesAvant(copies)
    const depart = fauxStorage()
    const st = creerStockage(depart)
    st.ecrireProfil({ ...profil, prenom: 'Léa', classe: 'cp' } as never)
    st.ecrirePartie('cp', partieCP as never)
    st.ecrirePartie('ce1', { ...partieCP, cotis: 7 } as never)
    // quota : 5 octets de moins que l'état final d'un import réussi, donc la dernière clé écrite déborde,
    // après les copies abîmées
    const essai = fauxStorage(depart.contenu())
    expect(importer(essai, texte)).toEqual({ ok: true })
    const tailleFinale = Object.entries(essai.contenu()).reduce((n, [k, v]) => n + k.length + v.length, 0)
    const cible = stockageQuota(depart.contenu(), tailleFinale - 5)
    const avant = Object.fromEntries(cible.m)

    let resultat: { ok: boolean } | undefined
    try {
      resultat = importer(cible, texte)
    } catch {
      resultat = undefined
    }
    if (resultat) expect(resultat.ok).toBe(false)
    expect(Object.fromEntries(cible.m)).toEqual(avant)
  })

  it('une copie abîmée de l’appareil n’est jamais écrasée par celle du fichier', () => {
    const cle = 'bacoti.abime.2026-12-14T10:00:00.000Z.bacoti.profil'
    const depart = stockageRempli()
    depart.setItem(cle, 'texte A')
    const texte = fichierCopiesAvant({ [cle]: 'texte B' })
    expect(importer(depart, texte)).toEqual({ ok: true })
    expect(Object.values(depart.contenu()).some((v) => v.includes('texte A'))).toBe(true)
  })

  it('import qui déborde : rien n’est perdu, le stockage est celui d’avant', () => {
    // Fichier volumineux : profil, parties et copies abîmées
    const gros = fauxStorage()
    const g = creerStockage(gros)
    g.ecrireProfil(profil as never)
    g.ecrirePartie('cm2', partieCM2 as never)
    g.ecrirePartie('cp', partieCP as never)
    for (let i = 0; i < 5; i++) gros.setItem(`bacoti.abime.${i}`, 'x'.repeat(400))
    const texte = exporter(gros)

    // Stockage cible : petit profil + 2 parties, quota juste au-dessus de son contenu
    const depart = stockageRempli()
    creerStockage(depart).ecrirePartie('cp', partieCP as never)
    const m = new Map(Object.entries(depart.contenu()))
    const taille = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0)
    const limite = taille() + 300
    let debordements = 0
    const cible = {
      get length() {
        return m.size
      },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
      setItem: (k: string, v: string) => {
        const apres = taille() - (m.has(k) ? k.length + m.get(k)!.length : 0) + k.length + String(v).length
        if (apres > limite) {
          debordements++
          throw new DOMException('quota', 'QuotaExceededError')
        }
        m.set(k, String(v))
      },
    }
    const avant = Object.fromEntries(m)

    let resultat: { ok: boolean } | undefined
    try {
      resultat = importer(cible, texte)
    } catch {
      resultat = undefined // lever est admis, à condition de ne rien perdre
    }
    expect(debordements).toBeGreaterThan(0)
    if (resultat) expect(resultat.ok).toBe(false)
    expect(Object.fromEntries(m)).toEqual(avant)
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
