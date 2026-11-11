import { LiteratureArticle } from '@/lib/pubmed';

const EUROPE_PMC_SEARCH_URL = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const MAX_RESULTS = 10;

type EuropePmcResult = {
  id?: string;
  source?: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title?: string;
  authorString?: string;
  authorList?: { author?: Array<{ fullName?: string; lastName?: string; firstName?: string }> };
  abstractText?: string;
  journalTitle?: string;
  journalInfo?: { printPublicationDate?: string; journal?: { title?: string } };
  firstPublicationDate?: string;
  pubYear?: string;
  publicationType?: string;
  isOpenAccess?: string;
};

type EuropePmcResponse = {
  resultList?: { result?: EuropePmcResult[] };
};

function getAuthors(result: EuropePmcResult): string[] {
  const detailedAuthors = result.authorList?.author
    ?.map((author) => author.fullName || [author.firstName, author.lastName].filter(Boolean).join(' '))
    .filter((author): author is string => Boolean(author));
  if (detailedAuthors?.length) return detailedAuthors;
  return result.authorString?.split(',').map((author) => author.trim()).filter(Boolean) ?? [];
}

function getPublicationDate(result: EuropePmcResult): string | undefined {
  return result.firstPublicationDate || result.journalInfo?.printPublicationDate || result.pubYear;
}

export async function searchEuropePmc(claim: string): Promise<LiteratureArticle[]> {
  const params = new URLSearchParams({
    query: claim,
    format: 'json',
    resultType: 'core',
    pageSize: String(MAX_RESULTS),
    sort: 'CITED desc',
  });
  const response = await fetch(`${EUROPE_PMC_SEARCH_URL}?${params}`);
  if (!response.ok) throw new Error('Europe PMC search is unavailable right now.');

  const payload = (await response.json()) as EuropePmcResponse;
  const records = payload.resultList?.result;
  if (!Array.isArray(records)) throw new Error('Europe PMC returned an unexpected search response.');

  return records.map((result) => {
    const pmid = result.pmid || (result.id && result.source === 'MED' ? result.id : undefined);
    const pmcid = result.pmcid;
    const doi = result.doi;
    return {
      pmid,
      pmcid,
      doi,
      title: result.title || 'Untitled article',
      authors: getAuthors(result),
      journal: result.journalTitle || result.journalInfo?.journal?.title,
      publicationDate: getPublicationDate(result),
      abstract: result.abstractText,
      articleType: result.publicationType,
      isOpenAccess: result.isOpenAccess === 'Y' ? true : result.isOpenAccess === 'N' ? false : undefined,
      sources: ['Europe PMC'],
      sourceLabel: 'Europe PMC',
      pubmedUrl: pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : undefined,
      europePmcUrl: pmcid ? `https://europepmc.org/articles/${pmcid}` : result.id ? `https://europepmc.org/article/${result.source ?? 'MED'}/${result.id}` : undefined,
    } satisfies LiteratureArticle;
  });
}
