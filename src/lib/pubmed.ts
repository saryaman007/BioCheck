export type LiteratureSourceName = 'PubMed' | 'Europe PMC';
export type LiteratureSourceLabel = LiteratureSourceName | 'Both Sources';

export type LiteratureArticle = {
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title: string;
  authors: string[];
  journal?: string;
  publicationDate?: string;
  abstract?: string;
  articleType?: string;
  isOpenAccess?: boolean;
  sources: LiteratureSourceName[];
  sourceLabel: LiteratureSourceLabel;
  pubmedUrl?: string;
  europePmcUrl?: string;
};

const EUTILS_BASE_URL = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const MAX_RESULTS = 10;

function getText(element: Element | null | undefined): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function getPublicationDate(article: Element): string | undefined {
  const articleDate = article.querySelector('ArticleDate');
  if (articleDate) {
    const year = getText(articleDate.querySelector('Year'));
    const month = getText(articleDate.querySelector('Month'));
    const day = getText(articleDate.querySelector('Day'));
    return [year, month, day].filter(Boolean).join('-') || undefined;
  }

  return getText(article.querySelector('PubDate')) || undefined;
}

function getArticleId(article: Element, idType: string): string | undefined {
  const id = Array.from(article.querySelectorAll('ArticleId')).find((candidate) => candidate.getAttribute('IdType') === idType);
  return getText(id) || undefined;
}

function parseArticles(xml: string): LiteratureArticle[] {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('PubMed returned an unreadable article response.');

  return Array.from(document.querySelectorAll('PubmedArticle')).map((article) => {
    const pmid = getText(article.querySelector('PMID')) || undefined;
    const pmcid = getArticleId(article, 'pmc');
    const authors = Array.from(article.querySelectorAll('AuthorList > Author'))
      .map((author) => {
        const collectiveName = getText(author.querySelector('CollectiveName'));
        if (collectiveName) return collectiveName;
        const lastName = getText(author.querySelector('LastName'));
        const initials = getText(author.querySelector('Initials'));
        return [lastName, initials].filter(Boolean).join(' ');
      })
      .filter(Boolean);
    const abstract = Array.from(article.querySelectorAll('AbstractText'))
      .map((abstractText) => {
        const label = abstractText.getAttribute('Label');
        const text = getText(abstractText);
        return label ? `${label}: ${text}` : text;
      })
      .filter(Boolean)
      .join(' ');
    const doi = getArticleId(article, 'doi');

    return {
      pmid,
      pmcid,
      doi,
      title: getText(article.querySelector('ArticleTitle')) || 'Untitled article',
      authors,
      journal: getText(article.querySelector('Journal > Title')) || undefined,
      publicationDate: getPublicationDate(article),
      abstract: abstract || undefined,
      articleType: getText(article.querySelector('PublicationTypeList > PublicationType')) || undefined,
      sources: ['PubMed'],
      sourceLabel: 'PubMed',
      pubmedUrl: pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : undefined,
      europePmcUrl: pmcid ? `https://europepmc.org/articles/${pmcid}` : undefined,
    } satisfies LiteratureArticle;
  });
}

export async function searchPubMed(claim: string): Promise<LiteratureArticle[]> {
  const searchParams = new URLSearchParams({
    db: 'pubmed',
    term: claim,
    retmode: 'json',
    retmax: String(MAX_RESULTS),
    sort: 'relevance',
  });
  const searchResponse = await fetch(`${EUTILS_BASE_URL}/esearch.fcgi?${searchParams}`);
  if (!searchResponse.ok) throw new Error('PubMed search is unavailable right now.');

  const searchData: unknown = await searchResponse.json();
  const idList = (searchData as { esearchresult?: { idlist?: unknown } }).esearchresult?.idlist;
  if (!Array.isArray(idList) || !idList.every((id): id is string => typeof id === 'string')) {
    throw new Error('PubMed returned an unexpected search response.');
  }
  if (idList.length === 0) return [];

  const fetchParams = new URLSearchParams({
    db: 'pubmed',
    id: idList.join(','),
    retmode: 'xml',
  });
  const articleResponse = await fetch(`${EUTILS_BASE_URL}/efetch.fcgi?${fetchParams}`);
  if (!articleResponse.ok) throw new Error('PubMed article details are unavailable right now.');

  return parseArticles(await articleResponse.text());
}
