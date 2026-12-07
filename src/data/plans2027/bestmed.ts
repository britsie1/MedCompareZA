import type { Scheme2027Overlay } from '../../types/medicalAid';

// Bestmed Medical Scheme (14 plans — effective 1 Jan 2027)
export const BESTMED_2027: Scheme2027Overlay = {
  overrides: {
    'bestmed-rhythm1': {
      effectiveDate: '1 Jan 2027',
      incomeBands: [
        { label: 'R0 – R9,000', minIncome: 0, maxIncome: 9000, principal: 1866, adult: 1866, child: 769 },
        { label: 'R9,001 – R14,000', minIncome: 9001, maxIncome: 14000, principal: 2176, adult: 2176, child: 925 },
        { label: 'R14,001+', minIncome: 14001, maxIncome: null, principal: 3886, adult: 3886, child: 2013 },
      ],
      watchOuts: [
        'Rhythm 1 does NOT cap child billing (all children billed; R2,013/child on Table C)',
        'Table C (R14,001+) jumps to R3,886/adult — Beat 2 gives much more freedom for less',
      ],
    },
    'bestmed-rhythm2': {
      effectiveDate: '1 Jan 2027',
      incomeBands: [
        { label: 'R0 – R5,500', minIncome: 0, maxIncome: 5500, principal: 3214, adult: 3054, child: 1882 },
        { label: 'R5,501+', minIncome: 5501, maxIncome: null, principal: 3762, adult: 3387, child: 1882 },
      ],
      watchOuts: [
        '2027 band consolidation cut Rhythm 2 to 2 bands (R5,501+ jumps to R3,762 main / R1,882 child)',
        'Beat 2 or Beat 3 Network often give better value for middle-income families',
      ],
    },
    'bestmed-beat1-network': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Network-discounted Beat 1 hospital plan from R2,439/mo + Tempo wellness',
      rates: { principal: 2439, adult: 1896, child: 999 },
      highlights: [
        'Saves ~10% vs Beat 1 with just a +4.5% child rate increase (R999/child) & Tempo wellness',
        'Very competitive R2,439 main / R999 child pure hospital pricing (adds child immunisations for 2027)',
      ],
    },
    'bestmed-beat1': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2712, adult: 2106, child: 1109 },
      atbSummary: 'Pure hospital plan (Beat 1 Network variant drops cost by ~10% to R2,439)',
      highlights: [
        'Cheapest full-choice "Any Hospital" pure hospital plan (R2,712/mo; child rate up just +4.5% to R1,109)',
        'Child rates apply all the way up to age 24 (capped at 3 children billed)',
      ],
    },
    'bestmed-beat2-network': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 2983, adult: 2318, child: 1220 },
      msaPercentage: 16,
      msaMonthly: { principal: 477, adult: 371, child: 195 },
      atbSummary: '16% MSA + new 2027 Best Bucks (R1,000/family) unlocked via Tempo screening',
      dayToDaySummary: '16% MSA (R5,724/yr main) + R1,000/family Best Bucks & Tempo wellness',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + preventive vaccines',
      maternitySummary: 'Bestmed Maternity Care Programme + R151/mo maternity supplement (up to 9 mo) & 2 postnatal visits',
      highlights: [
        'Saves ~10% vs Beat 2 while keeping 16% MSA, R1,000/family Best Bucks & +4.5% child rate moderation',
        'Under R3,000/mo single with child rates extending to age 24',
      ],
    },
    'bestmed-beat2': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 3315, adult: 2575, child: 1357 },
      msaPercentage: 16,
      msaMonthly: { principal: 530, adult: 412, child: 217 },
      atbSummary: '16% MSA + new 2027 Best Bucks (R1,000/family) unlocked via Tempo screening',
      dayToDaySummary: '16% MSA (R6,360/yr main) + R1,000/family Best Bucks & Tempo wellness',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + preventive vaccines',
      maternitySummary: 'Bestmed Maternity Care Programme + R151/mo maternity supplement (up to 9 mo) & 2 postnatal visits',
      highlights: [
        'R879/mo cheaper than Discovery Essential Saver yet gives a LARGER 16% MSA (R6,360/yr) + Best Bucks',
        'Full choice of any private hospital + child rates up to age 24 (+4.5% child increase)',
      ],
    },
    'bestmed-beat3-network': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 4367, adult: 3115, child: 1542 },
      msaPercentage: 15,
      msaMonthly: { principal: 655, adult: 467, child: 231 },
      atbSummary: '15% MSA + R1,000/family Best Bucks + risk day-to-day, maternity & dental/optical pools',
      dayToDaySummary: '15% MSA (R7,860/yr main) + R1,000/family Best Bucks + risk maternity & dental',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + preventive vaccines',
      highlights: [
        'Saves ~10% vs Beat 3 while keeping 34 chronic conditions, Best Bucks & rich risk maternity',
        'Strong family value with R1,542/child up to age 24 (max 3 billed)',
      ],
    },
    'bestmed-beat3': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 4853, adult: 3462, child: 1712 },
      msaPercentage: 15,
      msaMonthly: { principal: 728, adult: 519, child: 257 },
      atbSummary: '15% MSA + R1,000/family Best Bucks + risk day-to-day, maternity & dental/optical pools',
      dayToDaySummary: '15% MSA (R8,736/yr main) + R1,000/family Best Bucks + risk maternity & dental',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + preventive vaccines',
      highlights: [
        'Standout family value: R1,048/mo cheaper per couple than Discovery Classic Saver',
        'Covers 34 chronic conditions + R1,000/family Best Bucks + risk-funded maternity & dental perks',
      ],
    },
    'bestmed-beat3-plus': {
      effectiveDate: '1 Jan 2027',
      tagline: 'Upgraded Beat 3 with a full 25% MSA (R16,116/yr) + Best Bucks & 34 chronic',
      rates: { principal: 5370, adult: 3989, child: 1988 },
      msaPercentage: 25,
      msaMonthly: { principal: 1343, adult: 997, child: 497 },
      atbSummary: '25% MSA (R16,116/yr main) + R1,000/family Best Bucks + risk maternity perks',
      dayToDaySummary: '25% MSA (R16,116/yr main) + R1,000/family Best Bucks + risk maternity & dental extras',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + preventive vaccines',
      highlights: [
        'Massive 25% MSA (R16,116/yr single) — R3,552/yr more MSA than Discovery Classic Saver',
        'Moderate +6.5% principal / +4.5% child 2027 increase + R1,000/family Best Bucks',
      ],
    },
    'bestmed-beat4': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 7991, adult: 6599, child: 1976 },
      msaPercentage: 14,
      msaMonthly: { principal: 1119, adult: 924, child: 277 },
      atbSummary: '14% MSA (R13,428/yr main) + R1,000/family Best Bucks + insured day-to-day limit (up to R16,876)',
      dayToDaySummary: '14% MSA (R13,428/yr main) + R1,000/family Best Bucks + insured GP/specialist/dental limits',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + preventive screenings',
      highlights: [
        'Any private hospital + 36 chronic conditions + R16,876 day-to-day safety net & Best Bucks',
        'Lower child rate (R1,976) than Discovery Classic Smart Comp or BonClassic',
      ],
      watchOuts: [
        'Pace 1 costs R1,642/mo LESS (R6,349) with 43 chronic & larger 19% MSA — compare closely!',
        '100% Bestmed Scheme Tariff for non-network specialists',
      ],
    },
    'bestmed-pace1': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 6349, adult: 4589, child: 1649 },
      msaPercentage: 19,
      msaMonthly: { principal: 1206, adult: 872, child: 313 },
      atbSummary: '19% MSA + R1,000/family Best Bucks + extensive insured risk day-to-day limits',
      dayToDaySummary: '19% MSA (R14,472/yr main) + Best Bucks + risk-funded GPs, specialists, dental & optical',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + bone density screening (45+)',
      highlights: [
        'True comprehensive cover (43 chronic, 19% MSA + risk pools + Best Bucks) at R6,349/mo (+7.0%)',
        'Lower adult & child rates than Discovery Classic Smart Comp or BonClassic',
      ],
    },
    'bestmed-pace2': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 9511, adult: 9327, child: 2097 },
      msaPercentage: 14,
      msaMonthly: { principal: 1332, adult: 1306, child: 294 },
      atbSummary: '14% MSA + R1,000/family Best Bucks + high insured day-to-day pools',
      dayToDaySummary: '14% MSA (R15,984/yr main) + Best Bucks + very high risk day-to-day & specialist limits',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + executive preventive screening',
      oncologySummary: 'Comprehensive ICON oncology + R218,616/yr biological/high-cost medicine limit',
      highlights: [
        'Covers 50 chronic conditions + substantial insured dental/optical/specialist pools + Best Bucks',
        'R1,423/mo cheaper than Discovery Classic Comprehensive for a main member',
      ],
      watchOuts: [
        'Adult dependant rate (R9,327) is almost equal to main member',
        'Still reimburses at 100% scheme tariff (unlike Discovery 200% or Summit 300%)',
      ],
    },
    'bestmed-pace3': {
      effectiveDate: '1 Jan 2027',
      tagline: 'High-tier comprehensive plan: 47 chronic, R18.3k/yr MSA & richer specialist/dental pools',
      rates: { principal: 10919, adult: 8790, child: 1878 },
      msaPercentage: 14,
      msaMonthly: { principal: 1529, adult: 1231, child: 263 },
      atbSummary: '14% MSA (R18,348/yr main) + R1,000/family Best Bucks + executive day-to-day pools',
      dayToDaySummary: '14% MSA (R18,348/yr main) + Best Bucks + extensive risk GP, specialist, optical & dental pools',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + executive preventive screening',
      oncologySummary: 'Comprehensive ICON oncology + R437,523/yr biological/high-cost medicine limit',
      pediatricBenefit: 'Child rates up to age 24 + lower R1,878 child rate than Pace 2',
      highlights: [
        'Lower adult (R8,790) & child (R1,878) rates than Pace 2 with higher day-to-day & biological pools',
        'Couples pay R19,709 (vs Pace 2 R18,838) while gaining double the biological oncology limit',
      ],
    },
    'bestmed-pace4': {
      effectiveDate: '1 Jan 2027',
      rates: { principal: 13641, adult: 13641, child: 3195 },
      msaPercentage: 3,
      msaMonthly: { principal: 409, adult: 409, child: 96 },
      atbSummary: '3% MSA + R1,000/family Best Bucks + ultra-rich insured day-to-day risk pools',
      wellnessProgram: 'Bestmed Tempo wellness + R1,000/family Best Bucks + executive preventive screening',
      oncologySummary: 'Unlimited protocol ICON oncology + R647,533/yr biological/high-cost medicine limit',
      watchOuts: [
        'Equal R13,641 rate for spouse/adult dependant (R27,282/mo couple)',
        'Still 100% scheme tariff (unlike Discovery Executive or Momentum Summit at 300%)',
      ],
    },
  },
};
