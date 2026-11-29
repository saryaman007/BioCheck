import { SearchHistoryEntry } from './history';

export const BIOTECH_TOPICS = [
  {
    name: 'Gene Editing & Genomics',
    keywords: [
      'crispr', 'cas9', 'cas12', 'cas13', 'gene editing', 'genome', 'genomic', 'dna',
      'rna', 'base editing', 'prime editing', 'mutation', 'genetic engineering', 'transgenic'
    ],
  },
  {
    name: 'Immunotherapy & Oncology',
    keywords: [
      'cancer', 'tumor', 'tumour', 'car-t', 'car t', 'oncology', 'chemotherapy', 'immunotherapy',
      'checkpoint inhibitor', 'pd-1', 'pdl1', 'pd-l1', 'ctla-4', 'antibody', 'monoclonal',
      'leukemia', 'lymphoma', 'melanoma', 'metastasis'
    ],
  },
  {
    name: 'Longevity & Aging',
    keywords: [
      'aging', 'ageing', 'longevity', 'lifespan', 'healthspan', 'senescence', 'senolytic',
      'telomere', 'rejuvenation', 'rapamycin', 'metformin', 'nad+', 'nmn', 'resveratrol', 'caloric restriction'
    ],
  },
  {
    name: 'Cell & Regenerative Medicine',
    keywords: [
      'stem cell', 'regenerative', 'ipsc', 'pluripotent', 'tissue engineering', 'organoid',
      'wound healing', 'cartilage', 'transplantation', 'graft', 'biomaterial'
    ],
  },
  {
    name: 'Neuroscience & Neurodegenerative',
    keywords: [
      'alzheimer', 'parkinson', 'dementia', 'neuro', 'brain', 'neuron', 'synapse',
      'cognitive', 'huntington', 'als', 'amyloid', 'tau', 'blood-brain barrier'
    ],
  },
  {
    name: 'Vaccines & Infectious Disease',
    keywords: [
      'vaccine', 'mrna vaccine', 'virus', 'viral', 'antiviral', 'bacteria', 'antibiotic',
      'antimicrobial', 'infection', 'pathogen', 'covid', 'sars-cov-2', 'influenza', 'hiv'
    ],
  },
  {
    name: 'Metabolic & Cardiovascular',
    keywords: [
      'diabetes', 'insulin', 'obesity', 'glp-1', 'glp1', 'semaglutide', 'tirzepatide',
      'metabolic', 'cardiovascular', 'heart', 'atherosclerosis', 'cholesterol', 'hypertension', 'lipid'
    ],
  },
  {
    name: 'Synthetic Biology & Bioengineering',
    keywords: [
      'synthetic biology', 'synbio', 'fermentation', 'bioreactor', 'biomanufacturing',
      'engineered bacteria', 'engineered yeast', 'protein engineering', 'directed evolution', 'crispr-based biosensor'
    ],
  },
];

export const OTHER_TOPIC = 'Other / Unclassified';

/**
 * Deterministically derives a biotechnology topic for an entry.
 * Checks:
 * 1. entry.topic if present on the object
 * 2. Keyword matching on claim text (and paper titles if available)
 * 3. Falls back to "Other / Unclassified"
 */
export function deriveTopic(entry: SearchHistoryEntry & { topic?: string }): string {
  if (entry.topic && typeof entry.topic === 'string' && entry.topic.trim()) {
    return entry.topic.trim();
  }

  const textToScan = [
    entry.claim || '',
    ...(entry.results?.slice(0, 3).map((p) => p.title) || []),
  ].join(' ').toLowerCase();

  for (const category of BIOTECH_TOPICS) {
    for (const keyword of category.keywords) {
      // Check for word boundary or direct presence
      const pattern = new RegExp(`\\b${keyword.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}`, 'i');
      if (pattern.test(textToScan)) {
        return category.name;
      }
    }
  }

  return OTHER_TOPIC;
}
