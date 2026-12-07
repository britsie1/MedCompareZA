import type { Scheme2027Overlay } from '../../types/medicalAid';

// Bonitas Medical Fund (15 active plans — effective 1 Jan 2027; Standard Select merged into Standard)
export const BONITAS_2027: Scheme2027Overlay = {
  retired: {
    'bonitas-standard-select': {
      note: 'Consolidated into Bonitas Standard effective 1 Jan 2027',
      replacementId: 'bonitas-standard',
    },
  },
  overrides: {
    'bonitas-boncore': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 1368, adult: 1368, child: 1368 },
      plannedAdmissionCopay: 'R5,735 per planned admission (excl. MVA, maternity & PMB); R15,310 voluntary non-network',
      plannedAdmissionCopaySeverity: 'high',
      highlights: [
        'Lowest Bonitas flat rate at R1,368/month (+7.3%) with no income proof required',
        'Covers 28 chronic conditions (27 PMBs + depression) + virtual GP care',
      ],
      watchOuts: [
        'R5,735 planned admission co-pay in-network & R15,310 outside BonCore network',
        'Flat R1,368 child rate makes it poor value for multi-child families vs BonEssential Select (R834/child)',
      ],
    },
    'bonitas-bonstart': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 1720, adult: 1720, child: 1720 },
      highlights: [
        'Flat R1,720 rate (+7.3%) with no income proof required — includes virtual & network GPs',
        'Covers 28 chronic conditions (adds depression allowance above PMB 27)',
      ],
      watchOuts: [
        'Flat R1,720 per child makes it expensive for families with children',
        '30% co-payment if using a non-network hospital or non-DSP chronic pharmacy',
      ],
    },
    'bonitas-bonstart-plus': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Upgraded digital network plan with R965 child rates & richer day-to-day',
      rates: { principal: 2189, adult: 2082, child: 965 },
      pediatricBenefit: 'Affordable R965/mo child rate (up to age 24) + immunisations & GP care',
      highlights: [
        'Dedicated R965 child rate avoids BonStart’s flat-rate family penalty',
        'Includes network GP, basic dentistry, optometry & expanded Benefit Booster from risk',
      ],
    },
    'bonitas-boncap': {
      effectiveDate: '1 Jan 2027',
      incomeBands: [
        { label: 'R0 – R12,400', minIncome: 0, maxIncome: 12400, principal: 1929, adult: 1929, child: 909 },
        { label: 'R12,401 – R20,100', minIncome: 12401, maxIncome: 20100, principal: 2354, adult: 2354, child: 1083 },
        { label: 'R20,101 – R26,200', minIncome: 20101, maxIncome: 26200, principal: 3795, adult: 3795, child: 1436 },
        { label: 'R26,201+', minIncome: 26201, maxIncome: null, principal: 4657, adult: 4657, child: 1767 },
      ],
      atbSummary: 'Risk-funded day-to-day within BonCap network + new 2027 Benefit Booster (no MSA)',
      gpConsultations: 'Mandatory nomination of up to 2 BonCap Network GPs per beneficiary',
      wellnessProgram: 'Bonitas Wellness Screening & Benefit Booster (new to BonCap in 2027)',
      highlights: [
        'Generous income bracket ceiling (lowest tier up to R12,400/mo) + newly extended Benefit Booster',
        'Includes depression benefit & basic day-to-day network cover without MSA tracking',
      ],
      watchOuts: [
        '11.5% rate jump for 2027 — top band (R26,201+) costs R4,657/adult, pricier than BonSave',
        'Mandatory GP nomination & 30% penalty for non-network hospitals or non-DSP pharmacies',
      ],
    },
    'bonitas-bonessential-select': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2526, adult: 1850, child: 834 },
      plannedAdmissionCopay: 'R1,000 co-pay for non-PMB admissions in-network; 30% voluntary non-network co-pay',
      plannedAdmissionCopaySeverity: 'low',
      pediatricBenefit: 'Low R834/mo child rate (up to age 24) + immunisations',
      highlights: [
        'Very competitive R834/child & R1,850/adult hospital rates + expanded Benefit Booster',
        'Covers 28 chronic conditions (adds depression above statutory 27)',
      ],
      watchOuts: [
        'New 2027 R1,000 co-payment for non-PMB admissions + 30% co-payment outside Select network',
        '100% Bonitas Rate for non-network specialists (Gap Cover advised)',
      ],
    },
    'bonitas-bonessential': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3000, adult: 2217, child: 970 },
      plannedAdmissionCopay: 'R1,240 co-pay for non-PMB admissions in-network; 30% voluntary non-network co-pay',
      plannedAdmissionCopaySeverity: 'low',
      pediatricBenefit: 'Low R970/mo child rate (up to age 24) + childhood immunisations',
      highlights: [
        'Broader hospital network than BonEssential Select while keeping child rates at R970/mo',
        'Expanded Benefit Booster gives extra day-to-day funds after a wellness screening',
      ],
      watchOuts: [
        'New 2027 R1,240 co-payment for non-PMB in-network admissions (30% outside network)',
        '100% Bonitas Rate for non-network specialists (Gap Cover advised)',
      ],
    },
    'bonitas-hospital-standard': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3942, adult: 3320, child: 1498 },
      watchOuts: [
        '10.7% increase for 2027 — consider BonFit (R2,894 + 15% MSA) or BonSave (R4,343 + 25% MSA)',
        '100% Bonitas Rate for non-network specialists (Gap Cover advised)',
      ],
    },
    'bonitas-bonfit': {
      name: 'BonFit',
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2894, adult: 2168, child: 974 },
      msaPercentage: 15,
      msaMonthly: { principal: 433, adult: 325, child: 146 },
      atbSummary: '15% MSA (R5,196/yr main) + Benefit Booster risk pool after wellness check',
      dayToDaySummary: '15% MSA (R5,196/yr main) + Benefit Booster risk pool for GP & acute meds',
      highlights: [
        'Lowest-cost Bonitas savings plan (R2,894/mo, +7.3%) including R5,196/yr MSA + Benefit Booster',
        'Uses the broad 90+ Hospital Standard network & keeps child rates at R974/mo',
      ],
    },
    'bonitas-bonprime': {
      effectiveDate: '1 Jan 2027',
      tagline: '2027 MSA boosted to 18% (R7,668/yr main) + up to R8,000/family Benefit Booster',
      rates: { principal: 3548, adult: 2776, child: 1128 },
      msaPercentage: 18,
      msaMonthly: { principal: 639, adult: 500, child: 203 },
      atbSummary: '18% MSA (up from 16% in 2026) + up to R8,000/family Benefit Booster',
      dayToDaySummary: '18% MSA (R7,668/yr main) + Benefit Booster risk pool for day-to-day care',
      gpConsultations: 'Paid from Benefit Booster first, then 18% MSA',
      dentistryOptometry: 'Paid from 18% MSA (unused savings roll over)',
      highlights: [
        '2027 upgrade increases MSA from 16% to 18% (R7,668/yr main) while risk portion rose just 6.4%',
        'Strong family value (R1,128/child) paired with up to R8,000/family Benefit Booster',
      ],
    },
    'bonitas-primary': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3875, adult: 3032, child: 1232 },
      gpConsultations: 'Mandatory nomination of up to 2 network GPs; funded from insured pool + Benefit Booster',
      watchOuts: [
        'Mandatory GP nomination (up to 2 network GPs) & unused day-to-day expires year-end',
        '100% Bonitas Rate for non-network hospital specialists',
      ],
    },
    'bonitas-bonsave': {
      effectiveDate: '1 Jan 2027',
      tagline: 'High 25% savings account (R13,032/yr) + Benefit Booster on Bonitas Hospital Network',
      rates: { principal: 4343, adult: 3282, child: 1299 },
      msaPercentage: 25,
      msaMonthly: { principal: 1086, adult: 821, child: 325 },
      atbSummary: 'Benefit Booster (up to R12,000/family) adds risk buffer alongside 25% MSA',
      hospitalLimit: 'Unlimited (Bonitas Hospital Network)',
      hospitalAccess: 'network',
      hospitalNetworkLabel: 'Bonitas Hospital Network (30% non-network co-pay)',
      plannedAdmissionCopay: 'R0 in network; 30% co-payment for voluntary non-network hospital admissions',
      plannedAdmissionCopaySeverity: 'low',
      dayToDaySummary: '25% MSA (R13,032/yr main) + Benefit Booster + new 2027 Dental Emergency Benefit',
      highlights: [
        '25% MSA (R13,032/yr) + Benefit Booster beats Discovery Classic Saver MSA while costing R892/mo less',
        'Modest +7.3% 2027 increase & adds risk-funded Dental Emergency Benefit',
      ],
      watchOuts: [
        '2027 brochure confirms Bonitas hospital network applies (30% co-pay outside network)',
        '100% Bonitas Rate for non-network specialists & 27 CDL chronic conditions only',
      ],
    },
    'bonitas-standard': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Consolidated 2027 Standard plan: 34 chronic, rich insured day-to-day & Bonitas network',
      rates: { principal: 6474, adult: 5612, child: 1900 },
      hospitalLimit: 'Unlimited (Bonitas Hospital Network)',
      hospitalAccess: 'network',
      hospitalNetworkLabel: 'Bonitas Hospital Network (merged Standard Select)',
      plannedAdmissionCopay: 'R0 in network; 30% co-payment for voluntary non-network hospital admissions',
      plannedAdmissionCopaySeverity: 'low',
      gpConsultations: 'Mandatory nomination of up to 2 network GPs + insured pool + Benefit Booster (R3k/adult)',
      wellnessProgram: 'Bonitas Benefit Booster (up to R12,000/family; R3,000/adult, R1,500/child) + screening',
      chronicConditionsCount: 34,
      chronicSummary: '34 chronic conditions (27 PMBs + 7 additional) via DSP',
      highlights: [
        'Insured day-to-day limits mean no MSA anxiety + up to R12,000/family Benefit Booster',
        '34 chronic conditions + enhanced ICON oncology cover',
      ],
      watchOuts: [
        '2027 consolidation: now uses Bonitas Hospital Network (30% non-network co-pay) & mandatory GP nomination',
        'Chronic list reduced from 46 to 34 conditions for 2027; unused day-to-day expires year-end',
      ],
    },
    'bonitas-boncomplete': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 7256, adult: 5812, child: 1968 },
      msaPercentage: 15,
      msaMonthly: { principal: 1086, adult: 870, child: 294 },
      atbSummary: '15% MSA (R13,032/yr main) backed by Above Threshold Benefit & Benefit Booster',
      dayToDaySummary: '15% MSA (R13,032/yr main) + ATB safety net + Benefit Booster',
      highlights: [
        'R1,822/mo cheaper than BonClassic while keeping an ATB safety net & 15% MSA',
        'Saves R2,087/mo vs Discovery Classic Smart Comprehensive with lower child rates',
      ],
      watchOuts: [
        'Covers 32 chronic conditions (fewer than BonClassic 46 or BonComprehensive 61)',
        'Network-restricted hospital access & 100% Bonitas Rate for specialists',
      ],
    },
    'bonitas-bonclassic': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Hybrid flagship: 15% MSA + insured day-to-day + 46 chronic on Bonitas Hospital Network',
      rates: { principal: 9078, adult: 7792, child: 2241 },
      msaPercentage: 15,
      msaMonthly: { principal: 1362, adult: 1169, child: 336 },
      hospitalLimit: 'Unlimited (Bonitas Hospital Network)',
      hospitalAccess: 'network',
      hospitalNetworkLabel: 'Bonitas Hospital Network (30% non-network co-pay)',
      plannedAdmissionCopay: 'R0 in network; 30% co-payment for voluntary non-network hospital admissions',
      plannedAdmissionCopaySeverity: 'low',
      dayToDaySummary: '15% MSA (R16,344/yr main) + risk day-to-day & specialist thresholds',
      highlights: [
        'R1,856/mo cheaper than Discovery Classic Comprehensive with 46 chronic conditions',
        'Combines roll-over MSA flexibility with insured risk top-ups & specialised non-cancer meds',
      ],
      watchOuts: [
        '2027 network rule: 30% co-payment outside Bonitas Hospital Network & 100% specialist tariff',
        '10.2% increase brings couple premium to R16,870/mo',
      ],
    },
    'bonitas-boncomprehensive': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Bonitas pinnacle: Any hospital, 150% specialists, 61 chronic, MSA + unlimited ATB',
      rates: { principal: 13786, adult: 13000, child: 2808 },
      msaPercentage: 15,
      msaMonthly: { principal: 2068, adult: 1950, child: 421 },
      atbSummary: '15% MSA (R24,816/yr main) + Unlimited ATB after R5,650 main / R4,680 adult SPG',
      dayToDaySummary: '15% MSA (R24,816/yr main) + comprehensive Unlimited Above Threshold Benefit',
      highlights: [
        'Only Bonitas plan with open Any Private Hospital access in 2027 + 61 chronic conditions',
        '150% Bonitas Rate specialist cover + R24,816/yr MSA + Unlimited Above Threshold Benefit',
      ],
      watchOuts: [
        'Costs R13,786/mo single (+10.2%) — higher than Discovery Executive which offers 300% rate',
        'Still only 150% specialist tariff for non-network doctors (Gap Cover advised)',
      ],
    },
  },
};
