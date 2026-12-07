import type { Scheme2027Overlay } from '../../types/medicalAid';

// Medihelp Medical Scheme (11 plans — effective 1 Jan 2027)
export const MEDIHELP_2027: Scheme2027Overlay = {
  overrides: {
    'medihelp-medmove': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Entry student & budget network option from R864/mo with primary GP & hospital cover',
      incomeBands: [
        { label: 'R0 – R900 (Student)', minIncome: 0, maxIncome: 900, principal: 864, adult: 864, child: 864 },
        { label: 'R901+', minIncome: 901, maxIncome: null, principal: 1848, adult: 1848, child: 1848 },
      ],
      dentistryOptometry: 'Basic dental (adds 1 annual scale & polish age 12+ in 2027) & optical via network',
      wellnessProgram: 'Medihelp HealthPrint + 2027 Depression Support Programme & preventive screenings',
      highlights: [
        'Standout R864/month student / low-income tier with private network hospital & GP care',
        'R1,848/mo main rate (+6.6% lowest Medihelp increase) + new 2027 Depression Support & dental scaling',
      ],
    },
    'medihelp-medvital-elect': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2568, adult: 1866, child: 1080 },
      dayToDaySummary: 'Hospital cover + Added Insured Benefits (2027 standalone child ER <19, Care Extender 2 GPs)',
      gpConsultations: 'Care Extender (up to 2 GP visits after screening) + standalone child ER (<19) from risk',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits + ~R1,050 OTC) + Depression Support',
      highlights: [
        'Saves R732/mo (22%) vs MedVital while keeping the 2-child billing cap & age-26 child limit',
        '2027 upgrade adds standalone ER cover for children <19 & 2 Care Extender GP visits',
      ],
    },
    'medihelp-medvital': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3300, adult: 2532, child: 1134 },
      atbSummary: 'Pure hospital plan + Added Insured Benefits (MedVital Elect lowers cost to R2,568)',
      dayToDaySummary: 'Hospital cover + Added Insured Benefits (2027 standalone child ER <19, Care Extender 2 GPs)',
      gpConsultations: 'Care Extender (up to 2 GP visits after screening) + standalone child ER (<19) from risk',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits + ~R1,050 OTC) + Depression Support',
    },
    'medihelp-medreach': {
      effectiveDate: '1 Jan 2027',
      name: 'MedReach',
      tagline: 'Network day-to-day + hospital plan with no specialist referral penalty & 2-child cap',
      rates: { principal: 3612, adult: 2832, child: 1176 },
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
      highlights: [
        'No 35% out-of-hospital specialist referral co-payment + 2027 standalone child ER (<19)',
        'Insured day-to-day cover + Cancer Care Plus + 2-child cap for R3,612/mo',
      ],
    },
    'medihelp-medadd-elect': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3408, adult: 2670, child: 1188 },
      msaPercentage: 15,
      msaMonthly: { principal: 510, adult: 402, child: 180 },
      atbSummary: '15% MSA (R6,120/yr main) + Added Insured Benefits (child ER <19, Care Extender, maternity)',
      dayToDaySummary: '15% MSA (R6,120/yr main) + Added Insured Benefits for preventive, child ER & maternity',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
      highlights: [
        'Saves R912/mo (21%) vs standard MedAdd while keeping a 15% MSA & 2-child cap',
        '2027 adds standalone child ER benefit (<19) & 2 Care Extender GP visits outside SavingsNow',
      ],
    },
    'medihelp-medadd': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 4320, adult: 3642, child: 1464 },
      msaPercentage: 15,
      msaMonthly: { principal: 648, adult: 546, child: 222 },
      atbSummary: '15% MSA + Added Insured Benefits (MedAdd Elect network drops rate to R3,408)',
      dayToDaySummary: '15% MSA (R7,776/yr main) + Added Insured Benefits for preventive, child ER & maternity',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
    },
    'medihelp-medsaver': {
      effectiveDate: '1 Jan 2027',
      tagline: 'High 25% savings plan (R13,824/yr MSA) + any private hospital + 2-child cap',
      rates: { principal: 4620, adult: 3798, child: 1422 },
      msaPercentage: 25,
      msaMonthly: { principal: 1152, adult: 948, child: 354 },
      atbSummary: '25% MSA + Added Insured Benefits (preventive, maternity & 2027 standalone child ER <19)',
      dayToDaySummary: '25% MSA (R13,824/yr main) + risk maternity, child ER <19 & Care Extender benefits',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
      highlights: [
        '25% MSA (R13,824/yr single) at R615/mo less than Discovery Classic Saver (20% MSA)',
        'Only 2 children billed + child rates until age 26 + 2027 standalone child ER (<19)',
      ],
    },
    'medihelp-medprime-elect': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 5100, adult: 4302, child: 1482 },
      msaPercentage: 10,
      msaMonthly: { principal: 510, adult: 432, child: 150 },
      atbSummary: '10% MSA (R6,120/yr main) backed by rich insured day-to-day pools',
      dayToDaySummary: '10% MSA (R6,120/yr main) + insured GP, specialist, dental & optical pools',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
      highlights: [
        'Saves R1,122/mo (18%) vs MedPrime while keeping 35 chronic & insured day-to-day pools',
        'Incredible value for 3+ child families at R5,100/mo main member (+2027 child ER <19)',
      ],
    },
    'medihelp-medprime': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 6222, adult: 5262, child: 1818 },
      msaPercentage: 10,
      msaMonthly: { principal: 624, adult: 528, child: 180 },
      atbSummary: '10% MSA backed by rich insured day-to-day pools (MedPrime Elect drops to R5,100)',
      dayToDaySummary: '10% MSA (R7,488/yr main) + insured GP, specialist, acute med, dental & optical pools',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
    },
    'medihelp-medelite': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 9678, adult: 9060, child: 2622 },
      msaPercentage: 10,
      msaMonthly: { principal: 966, adult: 906, child: 264 },
      dayToDaySummary: '10% MSA (R11,592/yr main) + extensive insured GP, specialist, dental & optical cover',
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
      watchOuts: [
        '100% Medihelp Tariff for hospital specialists (unlike Discovery 200% or Summit 300%)',
        'Adult dependant rate (R9,060) is nearly as high as the principal member',
      ],
    },
    'medihelp-medplus': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 16800, adult: 16800, child: 4194 },
      wellnessProgram: 'Medihelp HealthPrint + Care Extender (2 GP visits) + Depression Support Programme',
      oncologySummary: 'Cancer Care Ultra (Tier 3) + exceptional cancer medicine list',
      watchOuts: [
        'Equal R16,800 adult rate (R33,600/mo couple) & 100% MHRP specialist tariff',
        'Momentum Summit & Discovery Executive offer 300% specialist cover for less per couple',
      ],
    },
  },
};
