export interface ParsedTransaction {
  type: 'income' | 'expense';
  amount: number;
  title: string;
  category: string;
  walletId?: string;
  note?: string;
}

export interface CategoryHint {
  name: string;
  type: 'income' | 'expense';
}

export interface WalletHint {
  id: string;
  label: string;
  type: string;
}

export interface InlineKeyboardButton {
  text: string;
  callback_data: string;
}

export interface InlineKeyboardMarkup {
  inline_keyboard: InlineKeyboardButton[][];
}

export const WALLET_LABELS: Record<string, string> = {
  cash: 'ငွေသား',
  kbz_pay: 'KBZPay',
  wave_pay: 'WavePay',
  aya_pay: 'AYA Pay',
  cb_pay: 'CBPay',
  uab_pay: 'UAB Pay',
  kbz_bank: 'KBZ Banking',
  aya_bank: 'AYA Banking',
  cb_bank: 'CB Banking',
  uab_bank: 'UAB Banking',
  yoma_bank: 'Yoma Bank',
  mab_bank: 'MAB Bank',
  a_bank: 'A Bank',
  mcb_bank: 'MCB Bank',
  custom: 'အခြား',
};

export function getYangonDateString(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function formatMoney(amount: number, currency = 'MMK'): string {
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(amount)} ${currency}`;
}

export async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  parseMode: 'HTML' | 'Markdown' = 'HTML',
  replyMarkup?: InlineKeyboardMarkup
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN is not configured.');
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: parseMode,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error('Telegram sendMessage failed:', response.status, body);
  }
}

export async function editTelegramMessage(
  chatId: number | string,
  messageId: number,
  text: string,
  replyMarkup?: InlineKeyboardMarkup
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  const response = await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: 'HTML',
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error('Telegram editMessageText failed:', response.status, body);
  }
}

export async function answerTelegramCallback(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      ...(text ? { text } : {}),
    }),
  });
}

function normalizeMyanmarDigits(input: string): string {
  const myanmarDigits = '၀၁၂၃၄၅၆၇၈၉';
  return input.replace(/[၀-၉]/g, (d) => String(myanmarDigits.indexOf(d)));
}

const KEYWORD_CATEGORY_HINTS: Array<{ keywords: RegExp; categoryMatchers: RegExp; type?: 'income' | 'expense' }> = [
  {
    type: 'expense',
    keywords: /\b(coffee|tea|lunch|dinner|breakfast|food|eat|snack|drink|milk|rice|noodle|mohinga|cafe|restaurant|meal)\b|ကော်ဖီ|လက်ဖက်ရည်|ထမင်း|ဟင်း|မုန့်|စား|သောက်/i,
    categoryMatchers: /food|dining|eat|meal|drink|စားသောက်/i,
  },
  {
    type: 'expense',
    keywords: /\b(grab|taxi|bus|train|uber|fuel|petrol|gas|parking|toll|flight|ticket|ride|transport)\b|ကား|ဆီ|လမ်း|ဘတ်စ်|တက္ကစီ/i,
    categoryMatchers: /transport|travel|commute|fuel|လမ်းစရိတ်/i,
  },
  {
    type: 'expense',
    keywords: /\b(shop|shopping|clothes|shoes|bag|mall|market|grocery|supermarket|lazada|shopee)\b|စျေး|ဈေး|ဝယ်|အင်္ကျီ|ဖိနပ်/i,
    categoryMatchers: /shop|grocery|market|စျေးဝယ်|ဈေးဝယ်/i,
  },
  {
    type: 'expense',
    keywords: /\b(bill|electric|electricity|water|wifi|internet|phone|topup|mpt|ooredoo|atom|mytel|rent|utility)\b|မီတာ|ရေ|ဖုန်း|ဘေလ်|အင်တာနက်|အိမ်လခ/i,
    categoryMatchers: /bill|util|phone|internet|rent|မီတာ|ဘေလ်/i,
  },
  {
    type: 'expense',
    keywords: /\b(movie|cinema|game|netflix|spotify|fun|party|karaoke|gym)\b|ရုပ်ရှင်|ဂိမ်း|အပန်းဖြေ/i,
    categoryMatchers: /entertain|fun|leisure|အပန်းဖြေ/i,
  },
  {
    type: 'income',
    keywords: /\b(salary|wage|payroll|paycheck)\b|လစာ/i,
    categoryMatchers: /salary|wage|လစာ/i,
  },
  {
    type: 'income',
    keywords: /\b(freelance|project|client|side|gig|consult)\b|အလွတ်တန်း|ပရောဂျက်/i,
    categoryMatchers: /freelance|project|အလွတ်တန်း/i,
  },
  {
    type: 'income',
    keywords: /\b(bonus|gift|reward|dividend|interest)\b|အပိုဆု|ဘောနပ်|လက်ဆောင်/i,
    categoryMatchers: /bonus|gift|အပိုဆု/i,
  },
];

function matchCategory(
  title: string,
  tag: string | null,
  type: 'income' | 'expense',
  categories: CategoryHint[]
): string {
  const typed = categories.filter((c) => c.type === type);
  const fallback = typed[0]?.name || (type === 'income' ? 'အခြားဝင်ငွေ' : 'အထွေထွေ');

  if (tag) {
    const q = tag.toLowerCase();
    const exact = typed.find((c) => c.name.toLowerCase() === q);
    if (exact) return exact.name;
    const partial = typed.find((c) => c.name.toLowerCase().includes(q));
    if (partial) return partial.name;
  }

  const lowerTitle = title.toLowerCase();
  const direct = typed.find((c) => lowerTitle.includes(c.name.toLowerCase()));
  if (direct) return direct.name;

  for (const hint of KEYWORD_CATEGORY_HINTS) {
    if (hint.type && hint.type !== type) continue;
    if (hint.keywords.test(title)) {
      const matched = typed.find((c) => hint.categoryMatchers.test(c.name));
      if (matched) return matched.name;
    }
  }

  return fallback;
}

function matchWallet(tag: string | null, wallets: WalletHint[]): string | undefined {
  if (!tag || wallets.length === 0) return wallets[0]?.id;
  const q = tag.toLowerCase().replace(/[_-]/g, '');
  const found = wallets.find((w) => {
    const labelNorm = w.label.toLowerCase().replace(/[\s_-]/g, '');
    const typeNorm = w.type.toLowerCase().replace(/[\s_-]/g, '');
    return labelNorm.includes(q) || typeNorm.includes(q);
  });
  return found?.id || wallets[0]?.id;
}

function parseByCommandOrRegex(
  rawText: string,
  categories: CategoryHint[],
  wallets: WalletHint[] = []
): ParsedTransaction | null {
  let text = normalizeMyanmarDigits(rawText).trim();

  // Extract optional #category and @wallet tags
  let categoryTag: string | null = null;
  let walletTag: string | null = null;

  text = text.replace(/#([^\s#@]+)/g, (_, tag) => {
    if (!categoryTag) categoryTag = tag;
    return '';
  });
  text = text.replace(/@([^\s#@]+)/g, (_, tag) => {
    if (!walletTag) walletTag = tag;
    return '';
  });
  text = text.replace(/\s+/g, ' ').trim();

  let forcedType: 'income' | 'expense' | null = null;
  let body = text;

  const cmdMatch = text.match(/^\/(expense|income|in|out)\s+(.+)$/i);
  if (cmdMatch) {
    const cmd = cmdMatch[1].toLowerCase();
    forcedType = cmd === 'income' || cmd === 'in' ? 'income' : 'expense';
    body = cmdMatch[2].trim();
  } else if (text.startsWith('+')) {
    forcedType = 'income';
    body = text.slice(1).trim();
  } else if (text.startsWith('-')) {
    forcedType = 'expense';
    body = text.slice(1).trim();
  }

  // Match patterns like "5000 Coffee", "5,000 Coffee", or "Coffee 5000"
  const amountFirst = body.match(/^(\d[\d,]*(?:\.\d+)?)\s+(.+)$/);
  const amountLast = body.match(/^(.+?)\s+(\d[\d,]*(?:\.\d+)?)$/);

  let amountStr: string | null = null;
  let title: string | null = null;

  if (amountFirst) {
    amountStr = amountFirst[1];
    title = amountFirst[2];
  } else if (amountLast && forcedType) {
    title = amountLast[1];
    amountStr = amountLast[2];
  }

  if (!amountStr || !title) {
    return null;
  }

  const amount = Number(amountStr.replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const cleanTitle = title.trim();
  const type = forcedType ?? 'expense';
  const category = matchCategory(cleanTitle, categoryTag, type, categories);
  const walletId = matchWallet(walletTag, wallets);

  return {
    type,
    amount,
    title: cleanTitle,
    category,
    ...(walletId ? { walletId } : {}),
  };
}

export function parseQuickTransaction(
  rawText: string,
  categories: CategoryHint[],
  wallets: WalletHint[] = []
): ParsedTransaction | null {
  return parseByCommandOrRegex(rawText, categories, wallets);
}
