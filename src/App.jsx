import { useState, useMemo } from 'react'
import {
  Package,
  Plus,
  X,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Scale,
  Info,
  Award,
} from 'lucide-react'
import airlinesData from './data/airlines.json'
import { calculate, formatResult } from './utils/calculator'

// Générateur d'ID simple
const mkId = () => Math.random().toString(36).slice(2, 9)
const mkBag = () => ({ id: mkId(), weight: '', l: '', w: '', h: '' })

// ─── Statuts fidélité ─────────────────────────────────────────────────────────
//
// AF Flying Blue : bonus = PIÈCES supplémentaires × 23 kg max chacune
// EK Weight Concept : bonus = KG sur la franchise totale cumulée
// EK Piece Concept  : Silver/Blue = 0, Gold/Platinum = +1 pièce

const AF_LOYALTY = [
  { id: 'none',     label: 'Sans statut', bonusPieces: 0, bonusLabel: null },
  { id: 'silver',   label: 'Silver',      bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'gold',     label: 'Gold',        bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'platinum', label: 'Platinum',    bonusPieces: 2, bonusLabel: '+2 pièces' },
  { id: 'ultimate', label: 'Ultimate',    bonusPieces: 2, bonusLabel: '+2 pièces' },
]

// EK Weight Concept — bonus en kg (Silver +12, Gold +16, Platinum +20)
const EK_LOYALTY_WEIGHT = [
  { id: 'none',     label: 'Sans statut', bonusKg: 0,  bonusLabel: null },
  { id: 'blue',     label: 'Blue',        bonusKg: 0,  bonusLabel: null },
  { id: 'silver',   label: 'Silver',      bonusKg: 12, bonusLabel: '+12 kg' },
  { id: 'gold',     label: 'Gold',        bonusKg: 16, bonusLabel: '+16 kg' },
  { id: 'platinum', label: 'Platinum',    bonusKg: 20, bonusLabel: '+20 kg' },
]

// EK Piece Concept — bonus en pièces (Silver/Blue = 0, Gold/Platinum = +1 pièce)
const EK_LOYALTY_PIECE = [
  { id: 'none',     label: 'Sans statut', bonusPieces: 0, bonusLabel: null },
  { id: 'blue',     label: 'Blue',        bonusPieces: 0, bonusLabel: null },
  { id: 'silver',   label: 'Silver',      bonusPieces: 0, bonusLabel: 'Aucun bonus' },
  { id: 'gold',     label: 'Gold',        bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'platinum', label: 'Platinum',    bonusPieces: 1, bonusLabel: '+1 pièce' },
]

// TK Miles&Smiles — Weight: bonus kg (équivalent +1 pièce 23 kg) / Piece: bonus pièces
const TK_LOYALTY_WEIGHT = [
  { id: 'none',     label: 'Sans statut',  bonusKg: 0,  bonusLabel: null },
  { id: 'silver',   label: 'Classic Plus', bonusKg: 23, bonusLabel: '+23 kg' },
  { id: 'gold',     label: 'Elite',        bonusKg: 23, bonusLabel: '+23 kg' },
  { id: 'platinum', label: 'Elite Plus',   bonusKg: 46, bonusLabel: '+46 kg' },
]
const TK_LOYALTY_PIECE = [
  { id: 'none',     label: 'Sans statut',  bonusPieces: 0, bonusLabel: null },
  { id: 'silver',   label: 'Classic Plus', bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'gold',     label: 'Elite',        bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'platinum', label: 'Elite Plus',   bonusPieces: 2, bonusLabel: '+2 pièces' },
]

// QR Privilege Club — Weight: bonusKg / Piece: bonusPieces
const QR_LOYALTY_WEIGHT = [
  { id: 'none',     label: 'Sans statut', bonusKg: 0,  bonusLabel: null },
  { id: 'silver',   label: 'Silver',      bonusKg: 15, bonusLabel: '+15 kg' },
  { id: 'gold',     label: 'Gold',        bonusKg: 20, bonusLabel: '+20 kg' },
  { id: 'platinum', label: 'Platinum',    bonusKg: 20, bonusLabel: '+20 kg' },
]
const QR_LOYALTY_PIECE = [
  { id: 'none',     label: 'Sans statut', bonusPieces: 0, bonusLabel: null },
  { id: 'silver',   label: 'Silver',      bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'gold',     label: 'Gold',        bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'platinum', label: 'Platinum',    bonusPieces: 1, bonusLabel: '+1 pièce' },
]

// BA Executive Club
const BA_LOYALTY = [
  { id: 'none',   label: 'Sans statut', bonusPieces: 0, bonusLabel: null },
  { id: 'blue',   label: 'Blue',        bonusPieces: 0, bonusLabel: null },
  { id: 'bronze', label: 'Bronze',      bonusPieces: 0, bonusLabel: null },
  { id: 'silver', label: 'Silver',      bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'gold',   label: 'Gold',        bonusPieces: 2, bonusLabel: '+2 pièces' },
]

// IB Iberia Plus
const IB_LOYALTY = [
  { id: 'none',    label: 'Sans statut', bonusPieces: 0, bonusLabel: null },
  { id: 'plata',   label: 'Plata',       bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'oro',     label: 'Oro',         bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'platino', label: 'Platino',     bonusPieces: 2, bonusLabel: '+2 pièces' },
]

// LH Miles & More
const LH_LOYALTY = [
  { id: 'none',     label: 'Sans statut',        bonusPieces: 0, bonusLabel: null },
  { id: 'silver',   label: 'Frequent Traveller', bonusPieces: 1, bonusLabel: '+1 pièce' },
  { id: 'gold',     label: 'Senator',            bonusPieces: 2, bonusLabel: '+2 pièces' },
  { id: 'platinum', label: 'HON Circle',         bonusPieces: 3, bonusLabel: '+3 pièces' },
]

// ─── Petits composants utilitaires ───────────────────────────────────────────

function SectionNumber({ n, active = true }) {
  return (
    <span
      className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold shrink-0 ${
        active ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'
      }`}
    >
      {n}
    </span>
  )
}

function Pill({ children, active, onClick, 'aria-label': ariaLabel }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={`px-4 py-2.5 min-h-[44px] rounded-full text-sm font-semibold border-2 transition-all tap-scale ${
        active
          ? 'bg-orange-500 text-white border-orange-500'
          : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300 active:bg-slate-50'
      }`}
    >
      {children}
    </button>
  )
}

// ─── Sélecteur de statut fidélité ─────────────────────────────────────────────

function LoyaltySelector({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label}>
      <div className="flex items-center gap-1.5 mb-2.5">
        <Award className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{label}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            aria-pressed={value === opt.id}
            className={`px-3 py-2 min-h-[36px] rounded-full text-xs font-semibold border-2 transition-all tap-scale ${
              value === opt.id
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
            }`}
          >
            {opt.label}
            {opt.bonusLabel && value === opt.id && (
              <span className="ml-1 text-orange-200 font-normal">{opt.bonusLabel}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function App() {
  const [airlineId, setAirlineId] = useState(null)
  const [zoneId, setZoneId] = useState(null)
  const [classId, setClassId] = useState(null)
  const [bags, setBags] = useState([mkBag()])
  const [copied, setCopied] = useState(false)
  const [afLoyalty, setAfLoyalty] = useState('none')
  const [ekLoyalty, setEkLoyalty] = useState('none')
  const [tkLoyalty, setTkLoyalty] = useState('none')
  const [qrLoyalty, setQrLoyalty] = useState('none')
  const [baLoyalty, setBaLoyalty] = useState('none')
  const [ibLoyalty, setIbLoyalty] = useState('none')
  const [lhLoyalty, setLhLoyalty] = useState('none')

  // ── Données dérivées ─────────────────────────────────────────────────────
  const airline = airlinesData.airlines.find((a) => a.id === airlineId)
  const zone = airline?.zones.find((z) => z.id === zoneId)
  const cls = zone?.classes.find((c) => c.id === classId)
  const isComplete = !!(airlineId && zoneId && classId)

  // Bonus fidélité zone-aware :
  //   AF → bonusPieces (Flying Blue)
  //   EK Weight Concept → bonusKg (Skywards +12/+16/+20 kg)
  //   EK Piece Concept  → bonusPieces (Skywards Gold/Plat +1 pièce)
  const ekLoyaltySystem = zone?.loyaltySystem ?? 'weight'

  const loyaltyBonusPieces = useMemo(() => {
    if (airlineId === 'air-france')
      return AF_LOYALTY.find((s) => s.id === afLoyalty)?.bonusPieces ?? 0
    if (airlineId === 'emirates' && ekLoyaltySystem === 'piece')
      return EK_LOYALTY_PIECE.find((s) => s.id === ekLoyalty)?.bonusPieces ?? 0
    if (airlineId === 'turkish-airlines' && zone?.loyaltySystem === 'piece')
      return TK_LOYALTY_PIECE.find((s) => s.id === tkLoyalty)?.bonusPieces ?? 0
    if (airlineId === 'qatar-airways' && zone?.loyaltySystem === 'piece')
      return QR_LOYALTY_PIECE.find((s) => s.id === qrLoyalty)?.bonusPieces ?? 0
    if (airlineId === 'british-airways')
      return BA_LOYALTY.find((s) => s.id === baLoyalty)?.bonusPieces ?? 0
    if (airlineId === 'iberia')
      return IB_LOYALTY.find((s) => s.id === ibLoyalty)?.bonusPieces ?? 0
    if (airlineId === 'lufthansa')
      return LH_LOYALTY.find((s) => s.id === lhLoyalty)?.bonusPieces ?? 0
    return 0
  }, [airlineId, afLoyalty, ekLoyalty, tkLoyalty, qrLoyalty, baLoyalty, ibLoyalty, lhLoyalty, ekLoyaltySystem, zoneId])

  const loyaltyBonusKg = useMemo(() => {
    if (airlineId === 'emirates' && ekLoyaltySystem === 'weight')
      return EK_LOYALTY_WEIGHT.find((s) => s.id === ekLoyalty)?.bonusKg ?? 0
    if (airlineId === 'turkish-airlines' && zone?.loyaltySystem === 'weight')
      return TK_LOYALTY_WEIGHT.find((s) => s.id === tkLoyalty)?.bonusKg ?? 0
    if (airlineId === 'qatar-airways' && zone?.loyaltySystem === 'weight')
      return QR_LOYALTY_WEIGHT.find((s) => s.id === qrLoyalty)?.bonusKg ?? 0
    return 0
  }, [airlineId, ekLoyalty, tkLoyalty, qrLoyalty, ekLoyaltySystem, zoneId])

  // Pièces effectives et franchise affichée dans la section 1
  const effectivePieces = cls ? cls.allowance.pieces + loyaltyBonusPieces : 0
  const effectiveAllowanceKg = cls
    ? cls.allowance.maxWeightPerPieceKg != null
      ? effectivePieces * cls.allowance.maxWeightPerPieceKg
      : cls.allowance.totalWeightKg + loyaltyBonusKg
    : 0

  // Bagages parsés (valeurs numériques)
  const bagsParsed = bags.map((b) => ({
    id: b.id,
    weight: parseFloat(b.weight) || 0,
    l: parseFloat(b.l) || 0,
    w: parseFloat(b.w) || 0,
    h: parseFloat(b.h) || 0,
  }))

  // Calcul mémoïsé
  const result = useMemo(() => {
    if (!airlineId || !zoneId || !classId) return null
    const a = airlinesData.airlines.find((x) => x.id === airlineId)
    const z = a?.zones.find((x) => x.id === zoneId)
    const c = z?.classes.find((x) => x.id === classId)
    if (!c) return null
    const hasWeight = bags.some((b) => parseFloat(b.weight) > 0)
    if (!hasWeight) return null
    return calculate(
      c,
      bags.map((b) => ({
        weight: parseFloat(b.weight) || 0,
        l: parseFloat(b.l) || 0,
        w: parseFloat(b.w) || 0,
        h: parseFloat(b.h) || 0,
      })),
      { bonusKg: loyaltyBonusKg, bonusPieces: loyaltyBonusPieces, oversizeFee: z?.oversizeFee ?? null }
    )
  }, [airlineId, zoneId, classId, bags, loyaltyBonusKg, loyaltyBonusPieces])

  // ── Gestionnaires ────────────────────────────────────────────────────────
  const handleSelectAirline = (id) => {
    setAirlineId(id)
    setZoneId(null)
    setClassId(null)
    setAfLoyalty('none')
    setEkLoyalty('none')
    setTkLoyalty('none')
    setQrLoyalty('none')
    setBaLoyalty('none')
    setIbLoyalty('none')
    setLhLoyalty('none')
    const a = airlinesData.airlines.find((x) => x.id === id)
    if (a?.zones.length === 1) setZoneId(a.zones[0].id)
  }

  const handleSelectZone = (id) => {
    setZoneId(id)
    setClassId(null)
  }

  const updateBag = (id, field, value) =>
    setBags((prev) => prev.map((b) => (b.id === id ? { ...b, [field]: value } : b)))

  const addBag = () => setBags((prev) => [...prev, mkBag()])

  const removeBag = (id) => {
    if (bags.length > 1) setBags((prev) => prev.filter((b) => b.id !== id))
  }

  const reset = () => {
    setAirlineId(null)
    setZoneId(null)
    setClassId(null)
    setBags([mkBag()])
    setCopied(false)
    setAfLoyalty('none')
    setEkLoyalty('none')
    setTkLoyalty('none')
    setQrLoyalty('none')
    setBaLoyalty('none')
    setIbLoyalty('none')
    setLhLoyalty('none')
  }

  const handleCopy = async () => {
    if (!result || !airline || !zone || !cls) return
    const text = formatResult(airline, zone, cls, bagsParsed, result)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.cssText = 'position:fixed;opacity:0;'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  // ── Rendu ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-dvh bg-slate-100">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-50 shadow-sm pt-safe pb-3">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="FlyMessenger"
            className="h-10 w-auto"
            onError={(e) => { e.target.style.display = 'none' }}
          />
        </div>
        <button
          onClick={reset}
          aria-label="Réinitialiser le formulaire"
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-orange-500 transition-colors min-h-[44px] px-3 rounded-xl hover:bg-orange-50 active:bg-orange-100"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span className="font-medium">Reset</span>
        </button>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 pb-safe space-y-4">
        {/* ── Section 1 : Compagnie & Classe ─────────────────────────────── */}
        <section className="bg-white rounded-2xl shadow-sm overflow-hidden" aria-label="Sélection compagnie et classe">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2.5">
            <SectionNumber n="1" />
            <h2 className="font-bold text-slate-800 text-sm">Compagnie &amp; Classe</h2>
          </div>

          <div className="p-4 space-y-5">
            {/* Compagnie */}
            <div role="group" aria-label="Choisir la compagnie aérienne">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2.5">
                Compagnie
              </p>
              <div className="grid grid-cols-2 gap-3">
                {airlinesData.airlines.map((a) => {
                  const isActive = airlineId === a.id
                  return (
                    <button
                      key={a.id}
                      onClick={() => handleSelectAirline(a.id)}
                      aria-pressed={isActive}
                      aria-label={`${a.name} (${a.iata})`}
                      className={`p-4 rounded-xl border-2 text-left transition-all tap-scale ${
                        isActive
                          ? 'border-orange-500 bg-orange-50'
                          : 'border-slate-200 bg-white hover:border-slate-300 active:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${
                          isActive ? 'bg-orange-500' : 'bg-slate-100'
                        }`}
                      >
                        <Package
                          className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`}
                          aria-hidden="true"
                        />
                      </div>
                      <div
                        className={`font-bold text-sm leading-tight ${
                          isActive ? 'text-orange-600' : 'text-slate-800'
                        }`}
                      >
                        {a.name}
                      </div>
                      <div
                        className={`text-xs font-semibold mt-0.5 ${
                          isActive ? 'text-orange-400' : 'text-slate-400'
                        }`}
                      >
                        {a.iata}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Statut Flying Blue — Air France uniquement */}
            {airlineId === 'air-france' && (
              <LoyaltySelector
                options={AF_LOYALTY}
                value={afLoyalty}
                onChange={setAfLoyalty}
                label="Statut Flying Blue"
              />
            )}

            {/* Statut Skywards — Emirates */}
            {airlineId === 'emirates' && (
              <LoyaltySelector
                options={ekLoyaltySystem === 'piece' ? EK_LOYALTY_PIECE : EK_LOYALTY_WEIGHT}
                value={ekLoyalty}
                onChange={setEkLoyalty}
                label={ekLoyaltySystem === 'piece' ? 'Skywards (Piece Concept)' : 'Skywards (Weight Concept)'}
              />
            )}

            {/* Miles&Smiles — Turkish Airlines */}
            {airlineId === 'turkish-airlines' && (
              <LoyaltySelector
                options={zone?.loyaltySystem === 'piece' ? TK_LOYALTY_PIECE : TK_LOYALTY_WEIGHT}
                value={tkLoyalty}
                onChange={setTkLoyalty}
                label={zone?.loyaltySystem === 'piece' ? 'Miles&Smiles (Piece)' : 'Miles&Smiles (Weight)'}
              />
            )}

            {/* Privilege Club — Qatar Airways */}
            {airlineId === 'qatar-airways' && (
              <LoyaltySelector
                options={zone?.loyaltySystem === 'piece' ? QR_LOYALTY_PIECE : QR_LOYALTY_WEIGHT}
                value={qrLoyalty}
                onChange={setQrLoyalty}
                label={zone?.loyaltySystem === 'piece' ? 'Privilege Club (Piece)' : 'Privilege Club (Weight)'}
              />
            )}

            {/* Executive Club — British Airways */}
            {airlineId === 'british-airways' && (
              <LoyaltySelector
                options={BA_LOYALTY}
                value={baLoyalty}
                onChange={setBaLoyalty}
                label="Executive Club"
              />
            )}

            {/* Iberia Plus — Iberia */}
            {airlineId === 'iberia' && (
              <LoyaltySelector
                options={IB_LOYALTY}
                value={ibLoyalty}
                onChange={setIbLoyalty}
                label="Iberia Plus"
              />
            )}

            {/* Miles & More — Lufthansa */}
            {airlineId === 'lufthansa' && (
              <LoyaltySelector
                options={LH_LOYALTY}
                value={lhLoyalty}
                onChange={setLhLoyalty}
                label="Miles & More"
              />
            )}

            {/* Zone (si plusieurs zones disponibles) */}
            {airline && airline.zones.length > 1 && (
              <div role="group" aria-label="Choisir la zone géographique">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2.5">
                  Zone
                </p>
                <div className="flex flex-wrap gap-2">
                  {airline.zones.map((z) => (
                    <Pill
                      key={z.id}
                      active={zoneId === z.id}
                      onClick={() => handleSelectZone(z.id)}
                      aria-label={`Zone ${z.name}`}
                    >
                      {z.name}
                    </Pill>
                  ))}
                </div>
              </div>
            )}

            {/* Classe */}
            {zone && (
              <div role="group" aria-label="Choisir la classe">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2.5">
                  Classe
                </p>
                <div className="flex flex-wrap gap-2">
                  {zone.classes.map((c) => (
                    <Pill
                      key={c.id}
                      active={classId === c.id}
                      onClick={() => setClassId(c.id)}
                      aria-label={`${c.name}, franchise ${c.allowance.totalWeightKg} kg`}
                    >
                      {c.name}
                      <span
                        className={`ml-1.5 text-xs font-normal ${
                          classId === c.id ? 'text-orange-200' : 'text-slate-400'
                        }`}
                      >
                        {c.allowance.totalWeightKg} kg
                      </span>
                    </Pill>
                  ))}
                </div>
              </div>
            )}

            {/* Récapitulatif franchise */}
            {cls && (
              <div
                className="bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-3 flex items-start gap-2.5"
                role="status"
                aria-live="polite"
              >
                <Scale className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm">
                  <span className="text-orange-800 font-bold">
                    Franchise incluse : {effectiveAllowanceKg} kg
                  </span>
                  <span className="text-orange-600 font-medium ml-1.5">
                    ({effectivePieces} pièce{effectivePieces > 1 ? 's' : ''}
                    {cls.allowance.maxWeightPerPieceKg
                      ? ` × ${cls.allowance.maxWeightPerPieceKg} kg max`
                      : ''})
                  </span>
                  {loyaltyBonusPieces > 0 && (
                    <span className="text-orange-500 text-xs ml-1.5 font-normal">
                      dont {loyaltyBonusPieces} pièce{loyaltyBonusPieces > 1 ? 's' : ''} offerte{loyaltyBonusPieces > 1 ? 's' : ''} (statut)
                    </span>
                  )}
                  {loyaltyBonusKg > 0 && (
                    <span className="text-orange-500 text-xs ml-1.5 font-normal">
                      +{loyaltyBonusKg} kg statut
                    </span>
                  )}
                  <br />
                  <span className="text-orange-400 text-xs">
                    Surdim. à partir de {cls.allowance.oversizeFeeStartCm ?? cls.allowance.maxLinearCm} cm — refus au-delà de {cls.allowance.maxLinearCm} cm (L+l+H)
                  </span>
                  {cls.allowance.maxPerPieceAbsoluteKg && (
                    <>
                      <br />
                      <span className="text-orange-400 text-xs">
                        Limite physique par pièce : {cls.allowance.maxPerPieceAbsoluteKg} kg max
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Section 2 : Saisie des bagages ─────────────────────────────── */}
        {isComplete && (
          <section
            className="bg-white rounded-2xl shadow-sm overflow-hidden"
            aria-label="Saisie des bagages"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <SectionNumber n="2" />
                <h2 className="font-bold text-slate-800 text-sm">Bagages</h2>
              </div>
              <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                {bags.length} / {effectivePieces} inclus
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {bags.map((bag, idx) => {
                const parsed = bagsParsed[idx]
                const linear = parsed.l + parsed.w + parsed.h
                const oversizeStart = cls.allowance.oversizeFeeStartCm ?? cls.allowance.maxLinearCm
                // linearExcess : centimètres au-delà du seuil de surdim (frais)
                const linearExcess = linear > 0 ? Math.max(0, linear - oversizeStart) : 0
                // linearRefused : au-delà de la limite absolue → refus possible
                const linearRefused = linear > 0 && linear > cls.allowance.maxLinearCm
                const perPieceExcess =
                  cls.allowance.maxWeightPerPieceKg != null
                    ? Math.max(0, parsed.weight - cls.allowance.maxWeightPerPieceKg)
                    : 0
                const absoluteExcess =
                  cls.allowance.maxPerPieceAbsoluteKg != null
                    ? Math.max(0, parsed.weight - cls.allowance.maxPerPieceAbsoluteKg)
                    : 0
                const isExtra = idx >= effectivePieces
                const hasIssue = perPieceExcess > 0 || linearExcess > 0 || linearRefused || absoluteExcess > 0

                return (
                  <div
                    key={bag.id}
                    className={`p-4 ${isExtra ? 'bg-amber-50/40' : ''}`}
                  >
                    {/* Entête du bagage */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 flex-wrap min-h-[28px]">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                            isExtra ? 'bg-amber-100' : hasIssue ? 'bg-red-100' : 'bg-slate-100'
                          }`}
                        >
                          <Package
                            className={`w-3.5 h-3.5 ${
                              isExtra
                                ? 'text-amber-600'
                                : hasIssue
                                ? 'text-red-500'
                                : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="font-bold text-slate-700 text-sm">
                          Bagage {idx + 1}
                        </span>
                        {isExtra && (
                          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">
                            hors franchise
                          </span>
                        )}
                        {perPieceExcess > 0 && (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">
                            +{perPieceExcess.toFixed(1)} kg
                          </span>
                        )}
                        {absoluteExcess > 0 && (
                          <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">
                            ⚠ dépasse 32 kg
                          </span>
                        )}
                        {linearRefused && (
                          <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">
                            ⛔ REFUSÉ {linear} cm
                          </span>
                        )}
                        {!linearRefused && linearExcess > 0 && (
                          <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold">
                            Surdim. {linear} cm
                          </span>
                        )}
                      </div>
                      {bags.length > 1 && (
                        <button
                          onClick={() => removeBag(bag.id)}
                          aria-label={`Supprimer le bagage ${idx + 1}`}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-400 hover:bg-red-50 transition-colors tap-scale"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Champs de saisie */}
                    <div className="space-y-3">
                      {/* Poids */}
                      <div>
                        <label
                          htmlFor={`weight-${bag.id}`}
                          className="text-xs font-bold text-slate-500 block mb-1.5"
                        >
                          Poids (kg) <span className="text-red-400" aria-hidden="true">*</span>
                        </label>
                        <input
                          id={`weight-${bag.id}`}
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          min="0"
                          placeholder="ex : 24.5"
                          value={bag.weight}
                          onChange={(e) => updateBag(bag.id, 'weight', e.target.value)}
                          aria-label={`Poids du bagage ${idx + 1} en kilogrammes`}
                          aria-invalid={perPieceExcess > 0 ? 'true' : 'false'}
                          className={`w-full h-12 border-2 rounded-xl px-3.5 text-base font-bold focus:outline-none focus:ring-2 transition-colors ${
                            perPieceExcess > 0 || absoluteExcess > 0
                              ? 'border-red-300 focus:ring-red-200 bg-red-50 text-red-800 placeholder-red-300'
                              : 'border-slate-200 focus:ring-orange-200 focus:border-orange-400 text-slate-800'
                          }`}
                        />
                        {perPieceExcess > 0 && (
                          <p className="text-xs text-red-600 mt-1 font-semibold" role="alert">
                            Excède la limite de {cls.allowance.maxWeightPerPieceKg} kg/pièce
                          </p>
                        )}
                        {absoluteExcess > 0 && (
                          <p className="text-xs text-red-700 mt-1 font-bold" role="alert">
                            ⚠ Dépasse la limite physique de {cls.allowance.maxPerPieceAbsoluteKg} kg par pièce
                          </p>
                        )}
                      </div>

                      {/* Dimensions */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1.5">
                          Dimensions L × l × H (cm)
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { field: 'l', label: 'Longueur', placeholder: 'L' },
                            { field: 'w', label: 'Largeur', placeholder: 'l' },
                            { field: 'h', label: 'Hauteur', placeholder: 'H' },
                          ].map(({ field, label, placeholder }) => (
                            <div key={field}>
                              <input
                                type="number"
                                inputMode="numeric"
                                step="1"
                                min="0"
                                placeholder={placeholder}
                                value={bag[field]}
                                onChange={(e) => updateBag(bag.id, field, e.target.value)}
                                aria-label={`${label} du bagage ${idx + 1} en centimètres`}
                                aria-invalid={linearExcess > 0 ? 'true' : 'false'}
                                className={`w-full h-12 border-2 rounded-xl px-2 text-sm text-center font-bold focus:outline-none focus:ring-2 transition-colors ${
                                  linearExcess > 0
                                    ? 'border-orange-300 focus:ring-orange-200 bg-orange-50 text-orange-800'
                                    : 'border-slate-200 focus:ring-orange-200 focus:border-orange-400 text-slate-800'
                                }`}
                              />
                            </div>
                          ))}
                        </div>

                        {/* Indicateur linéaire */}
                        {linear > 0 && (
                          <p
                            className={`text-xs mt-1.5 font-semibold ${
                              linearRefused
                                ? 'text-red-700'
                                : linearExcess > 0
                                ? 'text-orange-600'
                                : 'text-slate-400'
                            }`}
                            aria-live="polite"
                          >
                            {linearRefused ? (
                              <>
                                <AlertTriangle
                                  className="inline w-3 h-3 mr-0.5 -mt-0.5"
                                  aria-hidden="true"
                                />
                                Linéaire : {linear} cm — REFUSÉ (max {cls.allowance.maxLinearCm} cm)
                              </>
                            ) : linearExcess > 0 ? (
                              <>
                                <AlertTriangle
                                  className="inline w-3 h-3 mr-0.5 -mt-0.5"
                                  aria-hidden="true"
                                />
                                Linéaire : {linear} cm — surdimensionné +{linearExcess} cm (seuil {oversizeStart} cm)
                              </>
                            ) : (
                              <>Linéaire : {linear} cm ✓ (seuil surdim. {oversizeStart} cm)</>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Bouton ajouter */}
            <div className="p-4 pt-2">
              <button
                onClick={addBag}
                aria-label="Ajouter un bagage supplémentaire"
                className="w-full h-12 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 text-sm font-bold flex items-center justify-center gap-2 hover:border-orange-400 hover:text-orange-500 transition-all tap-scale"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Ajouter un bagage
              </button>
            </div>
          </section>
        )}

        {/* ── Section 3 : Résultat ────────────────────────────────────────── */}
        {result && (
          <section
            className="bg-white rounded-2xl shadow-sm overflow-hidden"
            aria-label="Résultat du calcul"
            aria-live="polite"
          >
            {/* Entête résultat */}
            <div
              className={`px-4 py-3.5 flex items-center gap-2.5 ${
                result.hasExcess
                  ? 'bg-gradient-to-r from-red-500 to-rose-500'
                  : 'bg-gradient-to-r from-green-500 to-emerald-500'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white/20 text-white text-xs flex items-center justify-center font-bold shrink-0">
                3
              </span>
              {result.hasExcess ? (
                <AlertTriangle className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
              )}
              <h2 className="font-bold text-white text-sm">
                {result.hasExcess ? 'Excédent détecté' : 'Conforme à la franchise'}
              </h2>
            </div>

            <div className="p-4 space-y-4">
              {/* Tableau récapitulatif */}
              <div className="bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
                <div className="flex justify-between items-center px-4 py-3 text-sm">
                  <span className="text-slate-600 font-medium">Poids total</span>
                  <span className="font-black text-slate-800 text-base">
                    {result.totalWeight.toFixed(1)} kg
                  </span>
                </div>
                <div className="flex justify-between items-center px-4 py-3 text-sm border-t border-slate-200">
                  <span className="text-slate-600 font-medium">
                    Franchise{loyaltyBonusPieces > 0 || loyaltyBonusKg > 0 ? ' (avec statut)' : ''}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {cls.allowance.maxWeightPerPieceKg
                      ? `${result.effectivePieces} × ${cls.allowance.maxWeightPerPieceKg} kg`
                      : `${result.totalAllowed} kg`}
                  </span>
                </div>
                {result.excessWeight > 0 && (
                  <div className="flex justify-between items-center px-4 py-3 text-sm border-t border-red-100 bg-red-50">
                    <span className="text-red-700 font-bold">Excédent poids</span>
                    <span className="font-black text-red-600 text-base">
                      +{result.excessWeight.toFixed(1)} kg
                    </span>
                  </div>
                )}
                {result.extraPieces > 0 && (
                  <div className="flex justify-between items-center px-4 py-3 text-sm border-t border-amber-100 bg-amber-50">
                    <span className="text-amber-700 font-bold">
                      Pièces hors franchise
                    </span>
                    <span className="font-black text-amber-600 text-base">
                      +{result.extraPieces}
                    </span>
                  </div>
                )}
                {result.hasAbsoluteExcess && (
                  <div className="flex items-start gap-2 px-4 py-3 text-sm border-t border-red-100 bg-red-50">
                    <AlertTriangle
                      className="w-4 h-4 text-red-500 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="text-red-700 font-semibold">
                      Un ou plusieurs bagages dépassent la limite physique de 32 kg — refus possible au comptoir.
                    </span>
                  </div>
                )}
                {result.dimRefused && (
                  <div className="flex items-start gap-2 px-4 py-3 text-sm border-t border-red-200 bg-red-50">
                    <AlertTriangle
                      className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="text-red-800 font-bold">
                      ⛔ Bagage refusé en soute — dépasse {cls.allowance.maxLinearCm} cm (L+l+H). Contacter la compagnie.
                    </span>
                  </div>
                )}
                {result.hasDimExcess && !result.dimRefused && (
                  <div className="flex items-start gap-2 px-4 py-3 text-sm border-t border-orange-100 bg-orange-50">
                    <AlertTriangle
                      className="w-4 h-4 text-orange-500 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="text-orange-700 font-semibold">
                      Surdimensionnement détecté
                      {result.oversizeInfo ? (
                        <>
                          {' '}— frais estimés{' '}
                          <span className="font-black">
                            ~{result.oversizeInfo.symbol}{result.oversizeInfo.minRate} à ~{result.oversizeInfo.symbol}{result.oversizeInfo.maxRate}
                          </span>
                          {result.oversizeInfo.airportOnly && (
                            <span className="ml-1.5 bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
                              {result.oversizeInfo.label ?? 'aéroport uniquement'}
                            </span>
                          )}
                        </>
                      ) : (
                        ' — contacter la compagnie pour les frais'
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Estimation des frais */}
              {result.hasExcess && result.counterFee > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Estimation des frais d'excédent
                  </p>

                  {/* Cas aéroport uniquement (AF excédent poids) */}
                  {!result.canBuyOnline && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <span className="text-xs text-slate-500 font-semibold">Au guichet</span>
                        <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-bold">aéroport uniquement</span>
                      </div>
                      <div className="text-2xl font-black text-slate-800 tabular-nums">
                        ~{result.symbol}{Math.round(result.counterFee)}
                        {result.counterFeeMax > result.counterFee && (
                          <span className="text-lg"> à ~{result.symbol}{Math.round(result.counterFeeMax)}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Cas online disponible (EK) */}
                  {result.canBuyOnline && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                        <div className="text-xs text-slate-500 font-semibold mb-1">Au guichet</div>
                        <div className="text-xl font-black text-slate-800 tabular-nums">
                          ~{result.symbol}{Math.round(result.counterFee)}
                          {result.counterFeeMax > result.counterFee && (
                            <div className="text-sm font-semibold text-slate-500">à ~{result.symbol}{Math.round(result.counterFeeMax)}</div>
                          )}
                        </div>
                      </div>
                      {result.onlineFee != null && (
                        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
                          <div className="text-xs text-orange-500 font-semibold mb-1">
                            En ligne{result.onlineDiscountPct > 0 ? ` −${result.onlineDiscountPct}%` : ''}
                          </div>
                          <div className="text-xl font-black text-orange-600 tabular-nums">
                            ~{result.symbol}{Math.round(result.onlineFee)}
                            {result.onlineFeeMax != null && result.onlineFeeMax > result.onlineFee && (
                              <div className="text-sm font-semibold text-orange-400">à ~{result.symbol}{Math.round(result.onlineFeeMax)}</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Note indicatif */}
                  <div className="flex items-start gap-2 text-xs text-slate-400 leading-snug">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong className="text-slate-500">Tarif indicatif</strong>
                      {result.isRange ? ' — fourchette, ' : ' — '}
                      variable selon le trajet. À vérifier sur le site de la compagnie.
                    </span>
                  </div>
                </div>
              )}

              {/* Surdim standalone : uniquement si pas de frais poids à afficher */}
              {result.hasDimExcess && !result.dimRefused && result.oversizeInfo && result.counterFee === 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Frais de surdimensionnement
                  </p>
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="text-xs text-orange-600 font-semibold">Estimation</span>
                      {result.oversizeInfo.airportOnly && (
                        <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-bold">
                          {result.oversizeInfo.label ?? 'aéroport uniquement'}
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-black text-orange-700 tabular-nums">
                      ~{result.oversizeInfo.symbol}{result.oversizeInfo.minRate}
                      <span className="text-lg"> à ~{result.oversizeInfo.symbol}{result.oversizeInfo.maxRate}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-slate-400 leading-snug">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong className="text-slate-500">Tarif indicatif</strong>
                      {' '}— fourchette, variable selon le trajet. À vérifier sur le site de la compagnie.
                    </span>
                  </div>
                </div>
              )}

              {/* Cas : pièces extra sans tarif calculé */}
              {result.hasExcess && result.extraPieces > 0 && result.counterFee === 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 font-medium">
                  Des bagages supplémentaires sont présents. Frais variables — vérifier auprès
                  de la compagnie.
                </div>
              )}

              {/* Cas : excédent détecté mais pas de tarif (ex: bagage > 32 kg hors palier) */}
              {result.hasExcess && result.counterFee === 0 && result.extraPieces === 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800 font-medium flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" aria-hidden="true" />
                  <span>
                    Excédent détecté — tarif non calculable automatiquement.
                    Veuillez contacter la compagnie.
                  </span>
                </div>
              )}

              {/* Tout OK */}
              {!result.hasExcess && !result.hasDimExcess && !result.dimRefused && (
                <div className="flex items-center justify-center gap-2 py-2 text-green-600 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Aucun excédent à prévoir
                </div>
              )}

              {/* Bouton copier */}
              <button
                onClick={handleCopy}
                aria-label="Copier le résultat dans le presse-papiers"
                className={`w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all tap-scale ${
                  copied
                    ? 'bg-green-500 text-white'
                    : 'bg-slate-800 text-white hover:bg-slate-700 active:bg-slate-900'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Résultat copié !
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    Copier le résultat
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* ── État vide ───────────────────────────────────────────────────── */}
        {!airlineId && (
          <div className="text-center py-12" aria-label="Instruction de démarrage">
            <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-orange-400" aria-hidden="true" />
            </div>
            <p className="text-slate-500 text-sm font-semibold">
              Sélectionnez une compagnie pour commencer
            </p>
            <p className="text-slate-400 text-xs mt-1">
              Les tarifs affichés sont indicatifs
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
