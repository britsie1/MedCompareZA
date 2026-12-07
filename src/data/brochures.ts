import type { PlanYear } from '../types/medicalAid';

const DISCOVERY_SLUGS: Record<string, string> = {
  'discovery-keycare-start-regional': 'keycare-plan-guide',
  'discovery-keycare-start': 'keycare-plan-guide',
  'discovery-keycare-core': 'keycare-plan-guide',
  'discovery-keycare-plus': 'keycare-plan-guide',

  'discovery-active-smart': 'smart-plan-guide',
  'discovery-essential-dynamic-smart': 'smart-plan-guide',
  'discovery-essential-smart': 'smart-plan-guide',
  'discovery-classic-smart': 'smart-plan-guide',

  'discovery-essential-smart-saver': 'smart-saver-plan-guide',
  'discovery-classic-smart-saver': 'smart-saver-plan-guide',

  'discovery-active-core': 'core-plan-guide',
  'discovery-essential-delta-core': 'core-plan-guide',
  'discovery-coastal-core': 'core-plan-guide',
  'discovery-essential-core': 'core-plan-guide',
  'discovery-classic-delta-core': 'core-plan-guide',
  'discovery-classic-core': 'core-plan-guide',

  'discovery-essential-delta-saver': 'saver-plan-guide',
  'discovery-essential-saver': 'saver-plan-guide',
  'discovery-coastal-saver': 'saver-plan-guide',
  'discovery-classic-delta-saver': 'saver-plan-guide',
  'discovery-classic-saver': 'saver-plan-guide',

  'discovery-essential-priority': 'priority-plan-guide',
  'discovery-classic-priority': 'priority-plan-guide',

  'discovery-classic-smart-comprehensive': 'comprehensive-plan-guide',
  'discovery-classic-comprehensive': 'comprehensive-plan-guide',

  'discovery-executive': 'executive-plan-guide',
};

const BONITAS_2026_FILES: Record<string, string> = {
  'bonitas-boncore': 'BonCore-2026.pdf',
  'bonitas-bonstart': 'BonStart-BonStart-Plus-2026-benefits-approved.pdf',
  'bonitas-bonstart-plus': 'BonStart-BonStart-Plus-2026-benefits-approved.pdf',
  'bonitas-boncap': 'BonCap-2026.pdf',
  'bonitas-bonessential': 'BonEssential-BonEssential-Select-2026.pdf',
  'bonitas-bonessential-select': 'BonEssential-BonEssential-Select-2026.pdf',
  'bonitas-hospital-standard': 'Hospital-standard-2026.pdf',
  'bonitas-bonfit': 'BonSave-BonFit-2026.pdf',
  'bonitas-bonsave': 'BonSave-BonFit-2026.pdf',
  'bonitas-bonprime': 'BonPrime-2026.pdf',
  'bonitas-primary': 'Primary-2026.pdf',
  'bonitas-standard': 'Standard-Standard-Select-2026.pdf',
  'bonitas-standard-select': 'Standard-Standard-Select-2026.pdf',
  'bonitas-boncomplete': 'BonComprehensive-BonComplete-2026.pdf',
  'bonitas-boncomprehensive': 'BonComprehensive-BonComplete-2026.pdf',
  'bonitas-bonclassic': 'BonClassic-2026.pdf',
};

const BONITAS_2027_FILES: Record<string, string> = {
  'bonitas-boncore': 'BonCore-2027.pdf',
  'bonitas-bonstart': 'Bonstart-Bonstart-plus-2027.pdf',
  'bonitas-bonstart-plus': 'Bonstart-Bonstart-plus-2027.pdf',
  'bonitas-boncap': 'BonCap-2027.pdf',
  'bonitas-bonessential': 'Bonessential-Bonessential-select-2027.pdf',
  'bonitas-bonessential-select': 'Bonessential-Bonessential-select-2027.pdf',
  'bonitas-hospital-standard': 'Hospital-standard-2027.pdf',
  'bonitas-bonfit': 'Bonsave-Bonfit-2027.pdf',
  'bonitas-bonsave': 'Bonsave-Bonfit-2027.pdf',
  'bonitas-bonprime': 'BonPrime-2027.pdf',
  'bonitas-primary': 'Primary-2027.pdf',
  'bonitas-standard': 'Standard-2027.pdf',
  'bonitas-boncomplete': 'BonComprehensive-BonComplete-2027.pdf',
  'bonitas-boncomprehensive': 'BonComprehensive-BonComplete-2027.pdf',
  'bonitas-bonclassic': 'Bonclassic-2027.pdf',
};

const MOMENTUM_OPTIONS: Record<string, string> = {
  'momentum-ingwe-connect': 'Ingwe',
  'momentum-ingwe': 'Ingwe',
  'momentum-evolve': 'Evolve',
  'momentum-custom': 'Custom',
  'momentum-custom-associated': 'Custom',
  'momentum-custom-any': 'Custom',
  'momentum-incentive': 'Incentive',
  'momentum-incentive-associated': 'Incentive',
  'momentum-incentive-any': 'Incentive',
  'momentum-extender': 'Extender',
  'momentum-extender-associated': 'Extender',
  'momentum-extender-any': 'Extender',
  'momentum-summit': 'Summit',
};

const BESTMED_2026_FILES: Record<string, string> = {
  'bestmed-rhythm1': 'rhythm/rhythm1-2026-product-brochure.pdf',
  'bestmed-rhythm2': 'rhythm/rhythm2-2026-product-brochure.pdf',
  'bestmed-beat1': 'beat/beat-1-product-brochure-2026-3.pdf',
  'bestmed-beat1-network': 'beat/beat-1-product-brochure-2026-3.pdf',
  'bestmed-beat2': 'beat/beat-2-product-brochure-2026-3.pdf',
  'bestmed-beat2-network': 'beat/beat-2-product-brochure-2026-3.pdf',
  'bestmed-beat3': 'beat/beat-3-product-brochure-2026-3.pdf',
  'bestmed-beat3-network': 'beat/beat-3-product-brochure-2026-3.pdf',
  'bestmed-beat3-plus': 'beat/beat-3-plus-product-brochure-2026-3.pdf',
  'bestmed-beat4': 'beat/beat-4-product-brochure-2026-3.pdf',
  'bestmed-pace1': 'pace/pace1-product-brochure-20262.pdf',
  'bestmed-pace2': 'pace/pace2-product-brochure-20262.pdf',
  'bestmed-pace3': 'pace/pace3-product-brochure-20262.pdf',
  'bestmed-pace4': 'pace/pace4-product-brochure-20262.pdf',
};

const BESTMED_2027_FILES: Record<string, string> = {
  'bestmed-rhythm1': 'rhythm/rhythm1-product-brochure-2027-v1.pdf',
  'bestmed-rhythm2': 'rhythm/rhythm2-product-brochure-2027-v1.pdf',
  'bestmed-beat1': 'beat/beat-1-product-brochure-2027-v1.pdf',
  'bestmed-beat1-network': 'beat/beat-1-product-brochure-2027-v1.pdf',
  'bestmed-beat2': 'beat/beat-2-product-brochure-2027-v1.pdf',
  'bestmed-beat2-network': 'beat/beat-2-product-brochure-2027-v1.pdf',
  'bestmed-beat3': 'beat/beat-3-product-brochure-2027-v1.pdf',
  'bestmed-beat3-network': 'beat/beat-3-product-brochure-2027-v1.pdf',
  'bestmed-beat3-plus': 'beat/beat-3-plus-product-brochure-2027-v1.pdf',
  'bestmed-beat4': 'beat/beat-4-product-brochure-2027-v1.pdf',
  'bestmed-pace1': 'pace/pace1-product-brochure-2027-v1.pdf',
  'bestmed-pace2': 'pace/pace2-product-brochure-2027-v1.pdf',
  'bestmed-pace3': 'pace/pace3-product-brochure-2027-v1.pdf',
  'bestmed-pace4': 'pace/pace4-product-brochure-2027-v1.pdf',
};

const MEDIHELP_SLUGS: Record<string, string> = {
  'medihelp-medmove': 'medmove',
  'medihelp-medvital': 'medvital',
  'medihelp-medvital-elect': 'medvital',
  'medihelp-medreach': 'medreach',
  'medihelp-medadd': 'medadd',
  'medihelp-medadd-elect': 'medadd',
  'medihelp-medsaver': 'medsaver',
  'medihelp-medprime': 'medprime',
  'medihelp-medprime-elect': 'medprime',
  'medihelp-medelite': 'medelite',
  'medihelp-medplus': 'medplus',
};

const FEDHEALTH_2026_FILES: Record<string, string> = {
  'fedhealth-myfed': 'Fedhealth-Interactive-myFED-Rates-and-Benefits-Guide-2026.pdf',
  'fedhealth-flexifed-savvy': 'Fedhealth-Interactive-flexiFED-Hospital-Plans-Rates-and-Benefits-Guide-2026.pdf',
  'fedhealth-flexifed-1': 'Fedhealth-flexiFED-1-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-1-elect': 'Fedhealth-flexiFED-1-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-2': 'Fedhealth-flexiFED-2-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-2-elect': 'Fedhealth-flexiFED-2-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-2-grid': 'Fedhealth-flexiFED-2-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-3-elect': 'Fedhealth-flexiFED-3-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-3-grid': 'Fedhealth-flexiFED-3-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-3': 'Fedhealth-flexiFED-3-Savings-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-4-elect': 'Fedhealth-flexiFED-4-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-4-grid': 'Fedhealth-flexiFED-4-Hospital-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-flexifed-4': 'Fedhealth-flexiFED-4-Savings-Plan-Individual-Option-brochure-2026.pdf',
  'fedhealth-maxima-exec': 'Fedhealth-maxima-EXEC-Individual-Option-brochure-2026.pdf',
  'fedhealth-maxima-plus': 'Fedhealth-maxima-PLUS-Individual-Option-brochure-2026.pdf',
};

const FEDHEALTH_2027_FILES: Record<string, string> = {
  'fedhealth-myfed': 'Fedhealth_myFED-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-savvy': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-1': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-1-elect': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-2': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-2-elect': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-2-grid': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-3-elect': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-3-grid': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-4-elect': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-4-grid': 'Fedhealth_flexiFED-Hospital-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-3': 'Fedhealth_flexiFED-Savings-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-flexifed-4': 'Fedhealth_flexiFED-Savings-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-surefed-essential': 'Fedhealth_Traditional-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-surefed-plus': 'Fedhealth_Traditional-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-maxima-exec': 'Fedhealth_Executive-Plans-Rates-and-Benefits-Guide_2027.pdf',
  'fedhealth-maxima-plus': 'Fedhealth_Executive-Plans-Rates-and-Benefits-Guide_2027.pdf',
};

export function getPlanBrochureUrl(planId: string, year: PlanYear): string {
  const discoverySlug = DISCOVERY_SLUGS[planId];
  if (discoverySlug) {
    return `https://www.discovery.co.za/wcm/discoverycoza/assets/faz/medical-aid/${year}/health-plan-guides/discovery-health-medical-scheme-${discoverySlug}.pdf`;
  }

  const bonitasFile =
    year === 2027 ? BONITAS_2027_FILES[planId] : BONITAS_2026_FILES[planId];
  if (bonitasFile) {
    const bonitasMonth = year === 2027 ? '2026/09' : '2026/03';
    return `https://www.bonitas.co.za/wp-content/uploads/${bonitasMonth}/${bonitasFile}`;
  }

  const momentumOption = MOMENTUM_OPTIONS[planId];
  if (momentumOption) {
    return `https://content.momentum.co.za/mmsa/complete_health/pdfs/Sales%20Tools/Brochures/${year}/MMS/${year}_Member_Brochure_${momentumOption}.pdf`;
  }

  const bestmedFile =
    year === 2027 ? BESTMED_2027_FILES[planId] : BESTMED_2026_FILES[planId];
  if (bestmedFile) {
    return `https://www.bestmed.co.za/-/media/project/bestmed/downloads/member_guides/${year}/${bestmedFile}`;
  }

  const medihelpSlug = MEDIHELP_SLUGS[planId];
  if (medihelpSlug) {
    return `https://www.medihelp.co.za/docs/default-source/about-medihelp-${year}/summaries/medihelp-summaries-${medihelpSlug}_eng-${year}.pdf`;
  }

  const fedhealthFile =
    year === 2027 ? FEDHEALTH_2027_FILES[planId] : FEDHEALTH_2026_FILES[planId];
  if (fedhealthFile) {
    const fedhealthMonth = year === 2027 ? '2026/09' : '2025/10';
    return `https://www.fedhealth.co.za/wp-content/uploads/${fedhealthMonth}/${fedhealthFile}`;
  }

  throw new Error(`Missing official brochure URL mapping for ${planId} (${year})`);
}
