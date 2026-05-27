/**
 * BaggageCalc — Moteur de calcul d'excédent bagage
 *
 * Types d'excédent supportés :
 *   "none"              : aucun excédent poids possible (Business/Première AF, EK Piece Business)
 *   "brackets"          : paliers fixes par poids de pièce — AF Economy/PremiumEco (aéroport uniquement)
 *   "per5kg"            : tranches de 5 kg — EK Weight Concept (achat en ligne possible)
 *   "perPieceOverweight": frais fixes par pièce surpoids — EK Piece Concept (aéroport uniquement)
 *
 * Bonus fidélité :
 *   bonusPieces : pièces supplémentaires — AF Flying Blue, EK Skywards Piece Concept
 *   bonusKg     : kg sur franchise totale — EK Skywards Weight Concept
 *
 * Surdimensionnement :
 *   oversizeFeeStartCm : seuil à partir duquel des frais de surdim s'appliquent (150 EK, 158 AF)
 *   maxLinearCm        : limite absolue de refus (300 cm pour les deux)
 */

/**
 * @param {Object} classConfig
 * @param {Array}  bags              [{ weight, l, w, h }]
 * @param {Object} [opts]
 * @param {number} [opts.bonusKg=0]
 * @param {number} [opts.bonusPieces=0]
 * @param {Object|null} [opts.oversizeFee=null]  Objet oversizeFee de la zone (facultatif)
 * @returns {Object}
 */
export function calculate(classConfig, bags, { bonusKg = 0, bonusPieces = 0, oversizeFee = null } = {}) {
  const { allowance, excessFee } = classConfig
  const { pieces, totalWeightKg, maxWeightPerPieceKg, maxPerPieceAbsoluteKg, maxLinearCm } = allowance

  // Seuil surdim : oversizeFeeStartCm si défini, sinon maxLinearCm (aucun surdim avant refus)
  const oversizeStart = allowance.oversizeFeeStartCm ?? maxLinearCm

  const effectivePieces = pieces + bonusPieces
  const effectiveTotalWeightKg =
    maxWeightPerPieceKg != null
      ? effectivePieces * maxWeightPerPieceKg
      : totalWeightKg + bonusKg

  // ── Analyse par bagage ───────────────────────────────────────────────────
  const bagResults = bags.map((bag, i) => {
    const linear = bag.l + bag.w + bag.h
    // dimExcess : centimètres au-delà du seuil de surdim (pas du max absolu)
    const dimExcess = linear > 0 ? Math.max(0, linear - oversizeStart) : 0
    // dimRefused : le bagage dépasse la limite physique absolue → refus
    const dimRefused = linear > 0 && linear > maxLinearCm
    const perPieceExcess =
      maxWeightPerPieceKg != null ? Math.max(0, bag.weight - maxWeightPerPieceKg) : 0
    const absoluteExcess =
      maxPerPieceAbsoluteKg != null ? Math.max(0, bag.weight - maxPerPieceAbsoluteKg) : 0
    return { index: i + 1, weight: bag.weight, linear, dimExcess, dimRefused, perPieceExcess, absoluteExcess }
  })

  const totalWeight = bags.reduce((sum, b) => sum + b.weight, 0)
  const extraPieces = Math.max(0, bags.length - effectivePieces)

  // ── Excédent poids (pour affichage tableau) ──────────────────────────────
  let excessWeight = 0
  if (maxWeightPerPieceKg != null) {
    excessWeight = bagResults.slice(0, effectivePieces).reduce((s, r) => s + r.perPieceExcess, 0)
  } else {
    excessWeight = Math.max(0, totalWeight - effectiveTotalWeightKg)
  }

  // ── Calcul des frais ─────────────────────────────────────────────────────
  let counterFee = 0
  let counterFeeMax = 0
  let onlineFee = null
  let onlineFeeMax = null
  let canBuyOnline = excessFee.canBuyOnline ?? false
  let onlineDiscountPct = 0

  const epf = excessFee.extraPieceFee  // raccourci

  if (excessFee.type === 'none') {
    // Aucun excédent poids — seulement frais pièces supplémentaires éventuels
    if (extraPieces > 0 && epf) {
      counterFee = extraPieces * epf.airportRate
      counterFeeMax = extraPieces * (epf.airportRateMax ?? epf.airportRate)
      if (epf.canBuyOnline && epf.onlineRate != null) {
        onlineFee = extraPieces * epf.onlineRate
        onlineFeeMax = extraPieces * (epf.onlineRateMax ?? epf.onlineRate)
        canBuyOnline = true
      }
    }

  } else if (excessFee.type === 'brackets') {
    // AF Economy/PremiumEco — paliers par POIDS DE LA PIÈCE, aéroport uniquement
    bags.slice(0, effectivePieces).forEach((bag) => {
      const w = bag.weight
      if (w > maxWeightPerPieceKg && excessFee.weightBrackets) {
        const bracket = excessFee.weightBrackets.find(br => w >= br.fromKg && w <= br.toKg)
        if (bracket) {
          counterFee += bracket.airportRate
          counterFeeMax += bracket.airportRate
        }
      }
    })
    // Frais pièces supplémentaires
    if (extraPieces > 0 && epf) {
      counterFee += extraPieces * epf.airportRate
      counterFeeMax += extraPieces * (epf.airportRateMax ?? epf.airportRate)
      if (epf.canBuyOnline && epf.onlineRate != null) {
        onlineFee = extraPieces * epf.onlineRate
        onlineFeeMax = extraPieces * (epf.onlineRateMax ?? epf.onlineRate)
        canBuyOnline = true
      }
    }

  } else if (excessFee.type === 'per5kg') {
    // EK Weight Concept — tranches de 5 kg — fourchette de tarifs selon la route
    if (excessWeight > 0) {
      const nb = Math.ceil(excessWeight / 5)
      const airMin = excessFee.per5kgAirportMin ?? excessFee.airportRatePer5kg ?? 75
      const airMax = excessFee.per5kgAirportMax ?? airMin
      const onlMin = excessFee.per5kgOnlineMin  ?? excessFee.onlineRatePer5kg  ?? 30
      const onlMax = excessFee.per5kgOnlineMax  ?? onlMin
      counterFee    = nb * airMin
      counterFeeMax = nb * airMax
      if (excessFee.canBuyOnline) {
        onlineFee    = nb * onlMin
        onlineFeeMax = nb * onlMax
        // Remise minimale : onlMin vs airMin (en général ~60%)
        onlineDiscountPct = Math.round((1 - onlMin / airMin) * 100)
        canBuyOnline = true
      }
    }

  } else if (excessFee.type === 'perPieceOverweight') {
    // Frais fixes par pièce surpoids — EK Piece, BA, IB, LH, QR Piece
    const overweightPieces = bagResults.slice(0, effectivePieces).filter(r => r.perPieceExcess > 0).length
    if (overweightPieces > 0) {
      counterFee    = overweightPieces * excessFee.airportRate
      counterFeeMax = overweightPieces * (excessFee.airportRateMax ?? excessFee.airportRate)
      if (excessFee.canBuyOnline && excessFee.onlineRate != null) {
        onlineFee    = overweightPieces * excessFee.onlineRate
        onlineFeeMax = overweightPieces * (excessFee.onlineRateMax ?? excessFee.onlineRate)
        onlineDiscountPct = Math.round((1 - excessFee.onlineRate / excessFee.airportRate) * 100)
        canBuyOnline = true
      }
    }
    // Frais pièces supplémentaires
    if (extraPieces > 0 && epf) {
      counterFee    += extraPieces * epf.airportRate
      counterFeeMax += extraPieces * (epf.airportRateMax ?? epf.airportRate)
      if (epf.canBuyOnline && epf.onlineRate != null) {
        onlineFee    = (onlineFee ?? 0) + extraPieces * epf.onlineRate
        onlineFeeMax = (onlineFeeMax ?? 0) + extraPieces * (epf.onlineRateMax ?? epf.onlineRate)
        canBuyOnline = true
      }
    }

  } else if (excessFee.type === 'perKg') {
    // Tarif au kilo — TK Weight Concept, QR Weight Concept, EasyJet surpoids
    if (excessWeight > 0) {
      const airMin = excessFee.perKgAirportMin ?? 10
      const airMax = excessFee.perKgAirportMax ?? airMin
      const onlMin = excessFee.perKgOnlineMin  ?? airMin
      const onlMax = excessFee.perKgOnlineMax  ?? onlMin
      counterFee    = excessWeight * airMin
      counterFeeMax = excessWeight * airMax
      if (excessFee.canBuyOnline) {
        onlineFee    = excessWeight * onlMin
        onlineFeeMax = excessWeight * onlMax
        onlineDiscountPct = Math.round((1 - onlMin / airMin) * 100)
        canBuyOnline = true
      }
    }
    // Frais pièces supplémentaires (si limite de pièces atteinte)
    if (extraPieces > 0 && epf) {
      counterFee    += extraPieces * epf.airportRate
      counterFeeMax += extraPieces * (epf.airportRateMax ?? epf.airportRate)
      if (epf.canBuyOnline && epf.onlineRate != null) {
        onlineFee    = (onlineFee ?? 0) + extraPieces * epf.onlineRate
        onlineFeeMax = (onlineFeeMax ?? 0) + extraPieces * (epf.onlineRateMax ?? epf.onlineRate)
        canBuyOnline = true
      }
    }
  }

  const hasDimExcess  = bagResults.some(r => r.dimExcess > 0)
  const dimRefused    = bagResults.some(r => r.dimRefused)
  const hasAbsoluteExcess = bagResults.some(r => r.absoluteExcess > 0)

  // Infos surdimensionnement (null si aucun bagage surdim)
  const oversizeInfo = hasDimExcess && oversizeFee
    ? {
        minRate:     oversizeFee.minRate,
        maxRate:     oversizeFee.maxRate,
        currency:    oversizeFee.currency,
        symbol:      oversizeFee.symbol,
        airportOnly: oversizeFee.airportOnly ?? false,
        label:       oversizeFee.label ?? null,
      }
    : null

  // hasWeightExcess
  let hasWeightExcess = false
  if (excessFee.type === 'per5kg') {
    hasWeightExcess = excessWeight > 0 || hasAbsoluteExcess
  } else if (excessFee.type === 'perKg') {
    hasWeightExcess = excessWeight > 0 || hasAbsoluteExcess
  } else if (excessFee.type === 'perPieceOverweight') {
    hasWeightExcess = counterFee > 0 ||
      bagResults.slice(0, effectivePieces).some(r => r.perPieceExcess > 0)
  } else {
    // brackets / none
    hasWeightExcess = counterFee > 0 || hasAbsoluteExcess
  }

  const isRange = counterFeeMax > counterFee ||
    (onlineFeeMax != null && onlineFeeMax > (onlineFee ?? 0))

  return {
    bags: bagResults,
    totalWeight,
    totalAllowed: effectiveTotalWeightKg,
    effectivePieces,
    extraPieces,
    excessWeight,
    counterFee,
    counterFeeMax,
    onlineFee,
    onlineFeeMax,
    canBuyOnline,
    onlineDiscountPct,
    isRange,
    currency: excessFee.currency,
    symbol: excessFee.symbol,
    hasDimExcess,
    dimRefused,
    oversizeInfo,
    hasAbsoluteExcess,
    hasExcess: hasWeightExcess || extraPieces > 0 || hasDimExcess || dimRefused,
  }
}

/**
 * Formate le résultat pour la copie presse-papiers
 */
export function formatResult(airline, zone, cls, bags, result) {
  const now = new Date().toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
  const { allowance } = cls
  const pieceLabel = result.effectivePieces > 1 ? 'pièces' : 'pièce'
  const oversizeStart = allowance.oversizeFeeStartCm ?? allowance.maxLinearCm

  const bagLines = bags.flatMap((b, i) => {
    const r = result.bags[i]
    const linear = b.l + b.w + b.h
    const dimStr = linear > 0 ? ` | ${b.l}×${b.w}×${b.h} cm (${linear} cm)` : ''
    const flags = []
    if (r.perPieceExcess > 0) flags.push(`+${r.perPieceExcess.toFixed(1)} kg`)
    if (r.absoluteExcess > 0) flags.push(`DÉPASSE ${allowance.maxPerPieceAbsoluteKg} kg`)
    if (r.dimRefused)         flags.push(`REFUSÉ ${linear} cm > ${allowance.maxLinearCm} cm`)
    else if (r.dimExcess > 0) flags.push(`SURDIM +${r.dimExcess} cm (seuil ${oversizeStart} cm)`)
    return [`  Bagage ${i + 1} : ${b.weight} kg${dimStr}${flags.length ? '  ⚠ ' + flags.join(', ') : ''}`]
  })

  const feeLines = []
  if (result.hasExcess && result.counterFee > 0) {
    feeLines.push('ESTIMATION FRAIS :')
    const symb = result.symbol
    const cMax = result.counterFeeMax > result.counterFee ? ` à ~${symb}${Math.round(result.counterFeeMax)}` : ''
    feeLines.push(`  Au guichet : ~${symb}${Math.round(result.counterFee)}${cMax}`)
    if (result.canBuyOnline && result.onlineFee != null) {
      const oMax = result.onlineFeeMax != null && result.onlineFeeMax > result.onlineFee
        ? ` à ~${symb}${Math.round(result.onlineFeeMax)}` : ''
      feeLines.push(`  En ligne   : ~${symb}${Math.round(result.onlineFee)}${oMax}`)
    } else if (!result.canBuyOnline) {
      feeLines.push('  !! Aéroport uniquement — achat en ligne non disponible pour le poids !!')
    }
  } else if (result.hasDimExcess && result.oversizeInfo) {
    const oi = result.oversizeInfo
    feeLines.push('SURDIMENSIONNEMENT DÉTECTÉ :')
    feeLines.push(`  Frais estimés : ~${oi.symbol}${oi.minRate} à ~${oi.symbol}${oi.maxRate}`)
    if (oi.airportOnly) feeLines.push('  !! Comptoir uniquement — paiement en ligne non disponible !!')
  } else if (result.dimRefused) {
    feeLines.push('⛔ BAGAGE REFUSÉ — dépasse 300 cm (L+l+H). Contacter la compagnie.')
  } else if (result.hasExcess) {
    feeLines.push('EXCÉDENT DÉTECTÉ — contacter la compagnie pour les tarifs')
  } else {
    feeLines.push('AUCUN EXCÉDENT À PRÉVOIR ✓')
  }

  const lines = [
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '     FlyMessenger Bagages',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `${airline.name}  ·  ${zone.name}`,
    `Classe : ${cls.name}`,
    '───────────────────────────',
    `Franchise : ${result.totalAllowed} kg — ${result.effectivePieces} ${pieceLabel}${allowance.maxWeightPerPieceKg ? ` × ${allowance.maxWeightPerPieceKg} kg max` : ''}`,
    `Linéaire max : ${allowance.maxLinearCm} cm / bagage (surdim à partir de ${oversizeStart} cm)`,
    '───────────────────────────',
    `Bagages (${bags.length}) :`,
    ...bagLines,
    '───────────────────────────',
    `Poids total   : ${result.totalWeight.toFixed(1)} kg`,
    result.excessWeight > 0 ? `EXCÉDENT POIDS: +${result.excessWeight.toFixed(1)} kg` : `Dans la franchise ✓`,
    result.extraPieces > 0 ? `PIÈCES EXTRA  : +${result.extraPieces} bagage(s)` : null,
    '───────────────────────────',
    ...feeLines,
    '───────────────────────────',
    '! TARIF INDICATIF — Vérifier sur le site de la compagnie',
    `Calculé le ${now}`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].filter(l => l !== null)

  return lines.join('\n')
}
