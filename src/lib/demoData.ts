import { Assessment, EvidenceItem, ValidatedEvidenceItem } from '@/lib/assessment';
import { LiteratureArticle } from '@/lib/pubmed';

export type DemoData = {
  claim: string;
  papers: LiteratureArticle[];
  assessment: Assessment;
};

const demoPapers: LiteratureArticle[] = [
  {
    title: 'CRISPR-Cas9 gene editing extends cellular lifespan in vitro',
    authors: ['Demo Author A', 'Demo Author B'],
    journal: 'Journal of Demo Biotechnology',
    publicationDate: '2024',
    pmid: 'DEMO-001',
    doi: '10.0000/demo.001',
    articleType: 'Research Article',
    sources: ['PubMed'],
    sourceLabel: 'PubMed',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=DEMO-001',
    abstract: 'This is a placeholder abstract for demo purposes only. No real data is represented here.',
  },
  {
    title: 'Gene therapy approaches show mixed results in aging models',
    authors: ['Demo Author C'],
    journal: 'Demo Review Journal',
    publicationDate: '2023',
    pmid: 'DEMO-002',
    doi: '10.0000/demo.002',
    articleType: 'Review',
    sources: ['Europe PMC'],
    sourceLabel: 'Europe PMC',
    europePmcUrl: 'https://europepmc.org/search?query=DEMO-002',
    abstract: 'This is a placeholder abstract for demo purposes only. No real data is represented here.',
  },
  {
    title: 'Replication challenges in cellular rejuvenation studies',
    authors: ['Demo Author D', 'Demo Author E'],
    journal: 'Demo Methods Journal',
    publicationDate: '2025',
    pmid: 'DEMO-003',
    doi: '10.0000/demo.003',
    articleType: 'Research Article',
    sources: ['PubMed', 'Europe PMC'],
    sourceLabel: 'Both Sources',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=DEMO-003',
    europePmcUrl: 'https://europepmc.org/search?query=DEMO-003',
    abstract: 'This is a placeholder abstract for demo purposes only. No real data is represented here.',
  },
];

function makeEvidenceItem(identifier: string, title: string, finding: string, relevance: string, stance: EvidenceItem['stance']): ValidatedEvidenceItem {
  return {
    identifier,
    title,
    finding,
    relevance,
    stance,
    isInvalid: false,
    matchedArticle: demoPapers.find((p) => `PMID ${p.pmid}` === identifier || p.title === title),
    url: undefined,
  };
}

const demoAssessment: Assessment = {
  verdict: 'MIXED EVIDENCE',
  claim_interpretation: '[DEMO] This is a placeholder interpretation of the claim for UI testing purposes.',
  executive_summary: '[DEMO] This is a placeholder executive summary. No real scientific assessment has been performed.',
  supporting_evidence: [
    makeEvidenceItem('PMID DEMO-001', demoPapers[0].title, '[DEMO] This paper reportedly shows supportive findings in an in vitro model.', '[DEMO] Included as an example of supporting evidence.', 'supports'),
  ],
  contradicting_evidence: [
    makeEvidenceItem('PMID DEMO-003', demoPapers[2].title, '[DEMO] This paper reportedly describes replication challenges that complicate the claim.', '[DEMO] Included as an example of contradicting evidence.', 'contradicts'),
  ],
  mixed_or_qualifying_findings: [
    makeEvidenceItem('PMID DEMO-002', demoPapers[1].title, '[DEMO] This review reportedly finds mixed results across aging models.', '[DEMO] Included as an example of mixed or qualifying findings.', 'qualifies'),
  ],
  limitations: [
    '[DEMO] This is a placeholder limitation about study design variability.',
    '[DEMO] This is a placeholder limitation about sample sizes in retrieved papers.',
  ],
  evidence_gaps: [
    '[DEMO] This is a placeholder evidence gap about missing long-term studies.',
    '[DEMO] This is a placeholder evidence gap about lack of human in vivo data.',
  ],
  overall_assessment: '[DEMO] This is a placeholder overall assessment for UI testing. It does not represent a real scientific conclusion.',
  evidenceQuality: {
    overallStrength: 'Moderate',
    strengthRationale: '[DEMO] In vitro findings and small models provide moderate early-stage evidence, but lack replicated clinical verification.',
    paperQuality: [
      {
        identifier: 'PMID DEMO-001',
        title: 'CRISPR-Cas9 gene editing extends cellular lifespan in vitro',
        studyType: 'in vitro study',
        sampleSize: 'n = 24 cell cultures',
        publicationYear: '2024',
        isPreliminary: true,
        limitations: ['Preliminary in vitro cell model without in vivo confirmation'],
      },
      {
        identifier: 'PMID DEMO-002',
        title: 'Gene therapy approaches show mixed results in aging models',
        studyType: 'systematic review',
        sampleSize: '42 reviewed studies',
        publicationYear: '2023',
        isPreliminary: false,
        limitations: ['High heterogeneity between analyzed animal models'],
      },
      {
        identifier: 'PMID DEMO-003',
        title: 'Replication challenges in cellular rejuvenation studies',
        studyType: 'methodology evaluation',
        sampleSize: '12 replication cohorts',
        publicationYear: '2025',
        isPreliminary: true,
        limitations: ['Protocol variations between participating laboratories'],
      },
    ],
  },
  inferenceSource: 'ON_DEVICE',
  modelUsed: 'Gemini Nano (On-Device)',
};

export const demoData: DemoData = {
  claim: 'Gene editing reverses cellular aging',
  papers: demoPapers,
  assessment: demoAssessment,
};
