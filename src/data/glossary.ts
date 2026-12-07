export interface GlossaryTerm {
  id: string;
  term: string;
  shortName: string;
  plainEnglish: string;
  tip: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'msa',
    term: 'Medical Savings Account (MSA)',
    shortName: 'MSA',
    plainEnglish:
      'A personal ring-fenced portion of your monthly contribution (often 10%–25%) used for day-to-day bills like GP visits, acute medicine, dental check-ups, and optometry. Unused money rolls over each year with interest and belongs to you if you leave the scheme.',
    tip: 'If you rarely visit doctors out of hospital, a pure Hospital Plan plus paying cash for the occasional GP visit often costs significantly less than paying into an MSA.',
  },
  {
    id: 'atb',
    term: 'Above Threshold Benefit (ATB) & Self-Payment Gap',
    shortName: 'ATB',
    plainEnglish:
      'Found on comprehensive plans: once your annual MSA runs out, you pay day-to-day costs out of pocket until you reach the scheme’s threshold (this out-of-pocket stretch is the Self-Payment Gap). Once crossed, the Above Threshold Benefit pays qualifying day-to-day claims from scheme risk.',
    tip: 'Check how large the Self-Payment Gap is for your household size—paying cash into a gap before ATB kicks in can surprise families mid-year.',
  },
  {
    id: 'pmb',
    term: 'Prescribed Minimum Benefits (PMB) & 27 CDL Chronic Conditions',
    shortName: 'PMB / CDL',
    plainEnglish:
      'By South African law, every registered medical aid plan—even the cheapest hospital plan—must cover emergency conditions, 271 medical conditions, and 27 Chronic Disease List (CDL) conditions (like asthma, hypertension, diabetes, and HIV) in full when you use Designated Service Providers.',
    tip: 'Higher-tier plans add 10 to 35 extra non-PMB chronic conditions (such as ADHD, depression, or rheumatoid arthritis) onto the statutory 27.',
  },
  {
    id: 'dsp',
    term: 'Designated Service Provider (DSP) & Network Hospitals',
    shortName: 'DSP / Network',
    plainEnglish:
      'A specific group of hospitals, GPs, specialists, or pharmacies that have an agreed tariff contract with your scheme. Staying inside the network means R0 co-payments and full PMB cover; going outside for planned procedures usually triggers a co-payment.',
    tip: 'In a life-threatening emergency, you can always go to the nearest hospital—stabilisation is covered as a PMB regardless of network.',
  },
  {
    id: 'tariff',
    term: 'Scheme Tariff (100% vs 150% vs 200% vs 300%)',
    shortName: 'Tariff %',
    plainEnglish:
      'Each scheme sets a base rate (100% of Scheme Tariff) for hospital doctors, surgeons, and anaesthetists. However, many South African private specialists charge 200% to 500% of that base rate. If your plan only pays 100%, you are liable for the shortfall unless the doctor is on a DSP contract or you have Gap Cover.',
    tip: 'A 200% or 300% plan drastically reduces unexpected hospital shortfalls, while a 100% plan pairs naturally with private Gap Cover.',
  },
  {
    id: 'gap-cover',
    term: 'Gap Cover',
    shortName: 'Gap Cover',
    plainEnglish:
      'A separate short-term insurance policy (typically R250–R550/month per household) that sits alongside a registered medical aid. When an in-hospital specialist bills 300% and your medical aid only pays 100%, Gap Cover pays the difference (and often covers hospital co-payments and oncology shortfalls).',
    tip: 'Gap Cover requires an active registered South African medical aid—and often saves more than upgrading from a 100% to a 300% medical aid plan.',
  },
  {
    id: 'income-banded',
    term: 'Income-Banded Plans',
    shortName: 'Income-Banded',
    plainEnglish:
      'Entry-level plans (like Discovery KeyCare, Bonitas BonCap, Momentum Ingwe, Bestmed Rhythm 1 & 2, Medihelp MedMove!, and Fedhealth myFED) where monthly premiums scale based on your verified gross monthly household income.',
    tip: 'Schemes verify income via payslips, IRP5s, or bank statements—and typically charge the highest adult earner’s bracket for the whole family.',
  },
  {
    id: 'child-cap',
    term: 'Child Billing Caps & Max Child Age',
    shortName: 'Child Caps',
    plainEnglish:
      'Most SA schemes stop charging monthly contributions after your 2nd or 3rd child dependant (making extra children free) and allow children to stay on lower child rates until age 21–27, sometimes longer if studying.',
    tip: 'For families with 3+ kids or university-age dependants, a 2-child billing cap (like Medihelp) or age-27 child rate (like Fedhealth) can save thousands every month.',
  },
];
