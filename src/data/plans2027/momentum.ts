import type { Scheme2027Overlay } from '../../types/medicalAid';

// Momentum Medical Scheme (13 plans — effective 1 Jan 2027)
export const MOMENTUM_2027: Scheme2027Overlay = {
  overrides: {
    'momentum-ingwe-connect': {
      effectiveDate: '1 Jan 2027',
      incomeBands: [
        { label: 'R0 – R1,600', minIncome: 0, maxIncome: 1600, principal: 1158, adult: 1158, child: 323 },
        { label: 'R1,601 – R9,800', minIncome: 1601, maxIncome: 9800, principal: 1344, adult: 1344, child: 352 },
        { label: 'R9,801 – R13,100', minIncome: 9801, maxIncome: 13100, principal: 1755, adult: 1755, child: 438 },
        { label: 'R13,101 – R18,850', minIncome: 13101, maxIncome: 18850, principal: 1892, adult: 1892, child: 470 },
        { label: 'R18,851 – R24,500', minIncome: 18851, maxIncome: 24500, principal: 3080, adult: 3080, child: 700 },
        { label: 'R24,501+', minIncome: 24501, maxIncome: null, principal: 3543, adult: 3543, child: 805 },
      ],
      pediatricBenefit: 'Very low child rates (from R323/mo) + immunisations via State/Connect',
      highlights: [
        'Very low R323–R470/mo child rates & R1,158–R1,892/mo adult rates for modest incomes',
        'Private hospitalisation via Connect network at near-clinic pricing (+7.3% 2027 increase)',
      ],
    },
    'momentum-ingwe': {
      effectiveDate: '1 Jan 2027',
      incomeBands: [
        { label: 'R0 – R1,600', minIncome: 0, maxIncome: 1600, principal: 699, adult: 699, child: 699 },
        { label: 'R1,601 – R9,800', minIncome: 1601, maxIncome: 9800, principal: 1998, adult: 1998, child: 793 },
        { label: 'R9,801 – R13,100', minIncome: 9801, maxIncome: 13100, principal: 2794, adult: 2794, child: 845 },
        { label: 'R13,101 – R18,850', minIncome: 13101, maxIncome: 18850, principal: 3805, adult: 3805, child: 887 },
        { label: 'R18,851 – R24,500', minIncome: 18851, maxIncome: 24500, principal: 4884, adult: 4884, child: 1418 },
        { label: 'R24,501+', minIncome: 24501, maxIncome: null, principal: 4905, adult: 4905, child: 1422 },
      ],
      highlights: [
        '6 granular income bands starting as low as R699/month for students/low earners',
        'Allows Any Private Hospital choice + R3,000/yr family specialist benefit (with referral)',
      ],
      watchOuts: [
        'ALL children are billed on Ingwe (no 3-child cap) — costly for 4+ kids',
        'Highest income band (R24,501+) is R4,905/adult — pricier than Custom/Incentive',
      ],
    },
    'momentum-evolve': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2176, adult: 2176, child: 2176 },
      plannedAdmissionCopay: 'R2,100 per planned hospital admission (exempt: emergencies/maternity); 30% non-network co-pay',
      dayToDaySummary: '4 virtual GP consultations/yr per beneficiary + OTC pharmacy benefit & HealthReturns',
      gpConsultations: '4 virtual GP consultations/yr per beneficiary (in-person GP out of pocket / HealthReturns)',
      highlights: [
        'Predictable R2,176 flat rate (+7.24% lowest Momentum increase) with 4 virtual GP consults/yr',
        'Strong Multiply & HealthReturns cash-back potential for healthy singles',
      ],
      watchOuts: [
        'CRITICAL: Chronic medication is strictly via STATE facilities only',
        'R2,100 upfront co-pay on planned admissions, 30% non-network co-pay & flat R2,176 child rate',
      ],
    },
    'momentum-custom': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2789, adult: 2110, child: 988 },
      highlights: [
        'Very competitive family hospital rate (R2,789 main / R988 child)',
        'Lets you pay less now and upgrade chronic/hospital tiers separately if needed',
      ],
    },
    'momentum-custom-associated': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3591, adult: 2785, child: 1269 },
    },
    'momentum-custom-any': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 4852, adult: 3894, child: 1732 },
      watchOuts: [
        'Costs R637/mo more than Discovery Classic Core while offering 100% vs 200% specialist rate',
        'No built-in MSA or GP consultation allowance',
      ],
    },
    'momentum-incentive': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3627, adult: 2862, child: 1391 },
      msaPercentage: 10,
      msaMonthly: { principal: 363, adult: 286, child: 139 },
      highlights: [
        'Lowest Momentum savings plan entry price (R3,627/mo) with 10% MSA',
        'Strong Multiply & HealthReturns rewards can effectively boost day-to-day funds',
      ],
    },
    'momentum-incentive-associated': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 5099, adult: 4054, child: 1937 },
      msaPercentage: 10,
      msaMonthly: { principal: 510, adult: 405, child: 194 },
    },
    'momentum-incentive-any': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 6543, adult: 5317, child: 2551 },
      msaPercentage: 10,
      msaMonthly: { principal: 654, adult: 532, child: 255 },
      dayToDaySummary: '10% MSA (R7,848/yr main) + HealthReturns earned from active wellness checks',
      watchOuts: [
        'R6,543/mo for only a 10% MSA & 100% MMS specialist rate — poor value vs Bestmed Beat 3 or BonSave',
        'No Above Threshold Benefit once the 10% MSA runs out',
      ],
    },
    'momentum-extender': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 8576, adult: 6505, child: 2523 },
      msaPercentage: 25,
      msaMonthly: { principal: 2144, adult: 1626, child: 631 },
      atbSummary: 'Extended Cover kicks in after threshold (R40,000 main / R34,700 adult / R11,500 child)',
      dayToDaySummary: '25% MSA (R25,728/yr main!) + Extended Cover safety net for ongoing expenses',
      highlights: [
        'No overall annual Rand limit on approved protocol cancer treatment',
        'Massive 25% MSA (R25,728/yr single) + Extended Cover threshold safety net',
      ],
    },
    'momentum-extender-associated': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 9811, adult: 7896, child: 2821 },
      msaPercentage: 25,
      msaMonthly: { principal: 2453, adult: 1974, child: 705 },
      atbSummary: 'Extended Cover kicks in after threshold (R40,000 main / R34,700 adult / R11,500 child)',
      dayToDaySummary: '25% MSA (R29,436/yr main!) + Extended Cover safety net for ongoing expenses',
      highlights: [
        'Unlimited approved protocol oncology + private courier DSP chronic cover',
        'Huge 25% MSA (R29,436/yr single) + Extended Cover at R1,123/mo less than Discovery Classic Comp',
      ],
    },
    'momentum-extender-any': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 12448, adult: 10025, child: 3571 },
      msaPercentage: 25,
      msaMonthly: { principal: 3112, adult: 2506, child: 893 },
      atbSummary: 'Extended Cover kicks in after threshold (R40,000 main / R34,700 adult / R11,500 child)',
      dayToDaySummary: '25% MSA (R37,344/yr main!) + Extended Cover safety net for ongoing expenses',
      highlights: [
        'Zero hospital or pharmacy network restrictions + unlimited protocol oncology',
        'Massive R37,344/yr single MSA + Extended Cover safety net',
      ],
      watchOuts: [
        'Costs R12,448/mo yet only covers 27 CDL chronic & 100% MMS specialist tariff',
        'Discovery Classic Comprehensive costs less while adding 22 extra chronic & 200% rate',
      ],
    },
    'momentum-summit': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 17870, adult: 14187, child: 4075 },
      atbSummary: 'R36,100/beneficiary overall annual day-to-day insured limit — no MSA needed',
      dayToDaySummary: 'Ultra-rich R36,100/beneficiary insured day-to-day cover across GPs, specialists, dental & optical',
      watchOuts: [
        'Highest Momentum contribution (R17,870 single / R32,057 couple)',
        'Overkill for younger/healthy households who can pair a lower plan with Gap Cover',
      ],
    },
  },
};
