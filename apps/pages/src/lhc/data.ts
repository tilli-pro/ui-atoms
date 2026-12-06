const fetchJson = <T>(url: string, options?: RequestInit) =>
  fetch(url, options)
    .then((res) => res.json() as Promise<T>)
    .catch((e) => {
      console.log(e);
      // no-op
      return null;
    });

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);
export const randomInteger = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const promiseChain = async <T>(
  opts: { onChain: (value: T) => void; signal?: AbortSignal },
  ...promises: ((...args: unknown[]) => Promise<T>)[]
) => {
  for (const promise of promises) {
    if (opts.signal?.aborted) break;

    // biome-ignore lint/performance/noAwaitInLoops: no I don't think I will
    await promise()
      .then(opts.onChain)
      .catch((e) => {
        console.log(e);
        // no-op
      });
  }
};

const pickRandom = <T>(array: T[]): T =>
  array[randomInteger(0, array.length - 1)] as T;

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

interface Quiz {
  category: string;
  id: string;
  correctAnswer: string;
  incorrectAnswers: string[];
  question: {
    text: string;
  };
  tags: string[];
  type: string;
  difficulty: string;
  regions: string[];
  isNiche: boolean;
  hint: string;
  explanation: string;
  sources: {
    urls: string[];
    checkedAt: string;
  };
}

interface MarkdownData {
  markdown: string;
  wordCount: number;
  sections: number;
}
interface MarkdownParams {
  sections: number;
  codeBlocks: boolean;
  tables: boolean;
  lists: boolean;
  links: boolean;
  images: boolean;
}

interface ReviewData {
  rating: number;
  title: string;
  body: string;
  author: string;
  date: string;
  verified: boolean;
  helpfulCount: number;
}
interface ReviewParams {
  minRating: number;
  maxRating: number;
  from: string;
  to: string;
}

interface TaskData {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignee: {
    id: string;
    name: string;
    avatarUrl: string;
  };
  blocker: string | null;
  dueDate: string;
  completedAt: string | null;
  createdAt: string;
  tags: string[];
  subtasks: {
    id: string;
    title: string;
    completed: boolean;
  }[];
}
interface TaskParams {
  from: string;
  to: string;
}

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  seller: {
    id: string;
    name: string;
    email: string;
    address: string;
  };
  buyer: {
    id: string;
    name: string;
    email: string;
  };
  lineItems: {
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  issueDate: string;
  dueDate: string;
  paidAt: string;
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  balanceDue: number;
}
interface InvoiceParams {
  currency: string;
  minItems: number;
  maxItems: number;
  taxRate: number;
  from: string;
  to: string;
}

interface AvatarData {
  url: string;
  style: string;
  seed: string;
}
interface AvatarParams {
  size: number;
}

type EndpointInput = Record<string, { item: unknown; params: unknown }>;
interface Endpoints extends EndpointInput {
  markdown: { item: MarkdownData; params: MarkdownParams };
  reviews: { item: ReviewData; params: ReviewParams };
  tasks: { item: TaskData; params: TaskParams };
  invoices: { item: InvoiceData; params: InvoiceParams };
  avatars: { item: AvatarData; params: AvatarParams };
}

type Endpoint = keyof Endpoints;
type EndpointData<E extends Endpoint> = {
  data: Endpoints[E]["item"][];
  meta: {
    endpoint: string;
    count: number;
    seed: number;
    params: Endpoints[E]["params"];
    generatedAt: string;
  };
};

const getIp = () =>
  fetchJson<{ ip: string }>("https://api.ipify.org?format=json").then(
    (_ip) => ({ endpoint: "ip", data: _ip }),
  );

const getQuiz = () =>
  fetchJson<Quiz[]>("https://the-trivia-api.com/v2/questions?limit=10").then(
    (data) => ({ endpoint: "tests", data }),
  );

const getRandomData = <E extends Endpoint>(
  endpoint: E,
  params?: Endpoints[E]["params"],
  opts = {
    count: randomInteger(8, 16),
    seed: randomInteger(1, 10000),
  },
): Promise<{ data: EndpointData<E> | null; endpoint: E }> => {
  return Promise.allSettled([
    fetchJson<EndpointData<E>>(
      `https://randomapi.dev/api/${endpoint}?count=${opts.count}&seed=${opts.seed}&${new URLSearchParams(params ? Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])) : {}).toString()}`,
    ),
    sleep(randomInteger(1, 2) * 50),
  ] as const).then(([results]) => ({
    endpoint,
    data: results.status === "fulfilled" ? results.value : null,
  }));
};

const getMarkdown = () => getRandomData("markdown");
const getReviews = () => getRandomData("reviews");
const getTasks = () => getRandomData("tasks");
const getInvoices = () => getRandomData("invoices");
const getAvatars = () => getRandomData("avatars");

export const dataFetchers = {
  getMarkdown,
  getReviews,
  getTasks,
  getInvoices,
  getAvatars,
};

export const loadData = (
  onChain: (value: { endpoint: string; data: unknown }) => void,
  signal = new AbortController().signal,
) =>
  promiseChain(
    { onChain, signal },
    getIp,
    getQuiz,
    ...Array.from({ length: randomInteger(3, 6) * 2 }, () =>
      pickRandom(Object.values(dataFetchers)),
    ),
  );
