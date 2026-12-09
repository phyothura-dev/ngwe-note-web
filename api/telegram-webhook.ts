import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from './_lib/firebaseAdmin.js';
import {
  WALLET_LABELS,
  answerTelegramCallback,
  editTelegramMessage,
  formatMoney,
  getYangonDateString,
  parseQuickTransaction,
  sendTelegramMessage,
  type CategoryHint,
  type InlineKeyboardButton,
  type InlineKeyboardMarkup,
  type WalletHint,
} from './_lib/telegram.js';

interface TelegramUpdate {
  message?: {
    message_id: number;
    text?: string;
    chat: {
      id: number;
      type: string;
    };
    from?: {
      id: number;
      username?: string;
      first_name?: string;
    };
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: {
      message_id: number;
      chat: {
        id: number;
      };
    };
    from?: {
      id: number;
      username?: string;
    };
  };
}

const HELP_TEXT = [
  '<b>NgweNote Bot Commands</b>',
  '',
  '• <code>/link CODE</code> — NgweNote account ချိတ်ဆက်ရန်',
  '• <code>/balance</code> — Wallet လက်ကျန်ငွေများ ကြည့်ရန်',
  '• <code>/summary</code> — ဒီလ ဝင်ငွေ/အသုံးစရိတ် အနှစ်ချုပ်',
  '• <code>/budgets</code> — ဒီလ ဘတ်ဂျက် အခြေအနေ ကြည့်ရန်',
  '• <code>/goals</code> — စုငွေရည်မှန်းချက်များ ကြည့်ရန်',
  '• <code>/expense 5000 Coffee</code> — အသုံးစရိတ် ထည့်ရန်',
  '• <code>/income 300000 Salary</code> — ဝင်ငွေ ထည့်ရန်',
  '• <code>/unlink</code> — Account ချိတ်ဆက်မှု ဖြုတ်ရန်',
  '',
  '<i>Tip:</i> <code>-5000 Coffee #food @kbz</code>, <code>+100000 Bonus</code> (သို့) <code>5000 Coffee</code> လို စာသားပို့ပြီးလည်း တိုက်ရိုက်မှတ်နိုင်ပါတယ်။',
].join('\n');

async function handleLinkCode(
  chatId: number,
  username: string | undefined,
  code: string
): Promise<void> {
  const db = getAdminDb();
  const normalizedCode = code.trim().toUpperCase();
  const codeRef = db.collection('telegramLinkCodes').doc(normalizedCode);
  const codeSnap = await codeRef.get();

  if (!codeSnap.exists) {
    await sendTelegramMessage(
      chatId,
      '❌ Link code မမှန်ကန်ပါ (သို့) သက်တမ်းကုန်သွားပါပြီ။ NgweNote App ထဲမှ code အသစ်ပြန်ထုတ်ပေးပါ။'
    );
    return;
  }

  const { uid, expiresAt } = codeSnap.data() as { uid: string; expiresAt: number };
  if (Date.now() > expiresAt) {
    await codeRef.delete();
    await sendTelegramMessage(
      chatId,
      '⏰ Link code သက်တမ်းကုန်သွားပါပြီ။ NgweNote App ထဲမှ code အသစ်ပြန်ထုတ်ပေးပါ။'
    );
    return;
  }

  const batch = db.batch();
  batch.set(db.collection('telegramUsers').doc(String(chatId)), {
    uid,
    username: username || null,
    linkedAt: new Date().toISOString(),
  });
  batch.set(
    db.collection('users').doc(uid),
    {
      telegramChatId: String(chatId),
      telegramUsername: username || null,
    },
    { merge: true }
  );
  batch.delete(codeRef);
  await batch.commit();

  await sendTelegramMessage(
    chatId,
    '✅ NgweNote account နဲ့ ချိတ်ဆက်ပြီးပါပြီ!\n\n' + HELP_TEXT
  );
}

async function getLinkedUid(chatId: number): Promise<string | null> {
  const db = getAdminDb();
  const snap = await db.collection('telegramUsers').doc(String(chatId)).get();
  if (!snap.exists) return null;
  return (snap.data()?.uid as string) || null;
}

const WALLET_LABELS: Record<string, string> = {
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

async function getBudgetAlertText(
  userRef: FirebaseFirestore.DocumentReference,
  category: string,
  dateStr: string,
  currency: string
): Promise<string> {
  const currentMonth = dateStr.slice(0, 7);
  const budgetSnap = await userRef
    .collection('budgets')
    .where('category', '==', category)
    .limit(1)
    .get();

  if (budgetSnap.empty) return '';
  const limit = Number(budgetSnap.docs[0].data().monthlyLimit) || 0;
  if (limit <= 0) return '';

  const monthExpSnap = await userRef
    .collection('expenses')
    .where('date', '>=', `${currentMonth}-01`)
    .get();
  let spent = 0;
  monthExpSnap.forEach((doc) => {
    const d = doc.data();
    if (d.category === category && typeof d.date === 'string' && d.date.startsWith(currentMonth)) {
      spent += Number(d.amount) || 0;
    }
  });
  const pct = Math.round((spent / limit) * 100);
  if (pct >= 100) {
    return `\n\n🚨 <b>Budget ကျော်လွန်နေပါပြီ!</b> (${category}: ${formatMoney(spent, currency)} / ${formatMoney(limit, currency)} - ${pct}%)`;
  }
  if (pct >= 80) {
    return `\n\n⚠️ <b>Budget သတိပေးချက်:</b> ${category} သည် ${pct}% (${formatMoney(spent, currency)} / ${formatMoney(limit, currency)}) သုံးစွဲပြီးပါပြီ။`;
  }
  return '';
}

function buildMainTxKeyboard(colCode: 'i' | 'e', docId: string): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        { text: '📂 Category', callback_data: `c:${colCode}:${docId}` },
        { text: '💳 Wallet', callback_data: `w:${colCode}:${docId}` },
        { text: '🗑 Undo', callback_data: `u:${colCode}:${docId}` },
      ],
    ],
  };
}

function chunkButtons(buttons: InlineKeyboardButton[], size = 2): InlineKeyboardButton[][] {
  const rows: InlineKeyboardButton[][] = [];
  for (let i = 0; i < buttons.length; i += size) {
    rows.push(buttons.slice(i, i + size));
  }
  return rows;
}

function formatWalletDisplay(data: FirebaseFirestore.DocumentData): string {
  const rawName = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : '';
  return rawName || WALLET_LABELS[String(data.type || '')] || (data.type as string) || 'Wallet';
}

function buildTxSummaryText(params: {
  type: 'income' | 'expense';
  title: string;
  amount: number;
  currency: string;
  category: string;
  walletLabel?: string;
  date: string;
  budgetAlert?: string;
}): string {
  const icon = params.type === 'income' ? '🟢 ဝင်ငွေ' : '🔴 အသုံးစရိတ်';
  const walletLine = params.walletLabel ? `\n• <b>Wallet:</b> ${params.walletLabel}` : '';
  return `${icon} မှတ်တမ်းတင်ပြီးပါပြီ!\n• <b>ခေါင်းစဉ်:</b> ${params.title}\n• <b>ပမာဏ:</b> ${formatMoney(params.amount, params.currency)}\n• <b>Category:</b> ${params.category}${walletLine}\n• <b>ရက်စွဲ:</b> ${params.date}${params.budgetAlert || ''}`;
}

async function handleCallbackQuery(
  callbackQuery: NonNullable<TelegramUpdate['callback_query']>
): Promise<void> {
  const chatId = callbackQuery.message?.chat?.id;
  const messageId = callbackQuery.message?.message_id;
  const data = callbackQuery.data || '';

  if (!chatId || !messageId || !data) {
    await answerTelegramCallback(callbackQuery.id);
    return;
  }

  const uid = await getLinkedUid(chatId);
  if (!uid) {
    await answerTelegramCallback(callbackQuery.id, 'Account မချိတ်ဆက်ရသေးပါ');
    return;
  }

  const parts = data.split(':');
  const action = parts[0];
  const colCode = parts[1] === 'i' ? 'i' : 'e';
  const docId = parts[2];
  if (!docId) {
    await answerTelegramCallback(callbackQuery.id);
    return;
  }

  const db = getAdminDb();
  const userRef = db.collection('users').doc(uid);
  const collectionName = colCode === 'i' ? 'incomes' : 'expenses';
  const txType: 'income' | 'expense' = colCode === 'i' ? 'income' : 'expense';
  const txRef = userRef.collection(collectionName).doc(docId);

  if (action === 'u') {
    const txSnap = await txRef.get();
    if (!txSnap.exists) {
      await answerTelegramCallback(callbackQuery.id, 'မှတ်တမ်း မရှိတော့ပါ');
      return;
    }
    const title = String(txSnap.data()?.title || '');
    await txRef.delete();
    await answerTelegramCallback(callbackQuery.id, 'ဖျက်ပြီးပါပြီ');
    await editTelegramMessage(chatId, messageId, `🗑 <b>${title}</b> မှတ်တမ်းကို ဖျက်လိုက်ပါပြီ။`);
    return;
  }

  const [userSnap, txSnap, catsSnap, walletsSnap] = await Promise.all([
    userRef.get(),
    txRef.get(),
    userRef.collection('categories').get(),
    userRef.collection('wallets').get(),
  ]);

  if (!txSnap.exists) {
    await answerTelegramCallback(callbackQuery.id, 'မှတ်တမ်း ရှာမတွေ့ပါ');
    return;
  }

  const txData = txSnap.data()!;
  const currency = (userSnap.data()?.currency as string) || 'MMK';
  const typedCategories = catsSnap.docs
    .map((d) => ({
      name: String(d.data().name || ''),
      type: d.data().type === 'income' ? ('income' as const) : ('expense' as const),
    }))
    .filter((c) => c.type === txType && c.name);
  const walletList = walletsSnap.docs.map((d) => ({
    id: d.id,
    label: formatWalletDisplay(d.data()),
  }));

  const currentWalletLabel = walletList.find((w) => w.id === txData.walletId)?.label;

  if (action === 'c') {
    const buttons = typedCategories.slice(0, 12).map((c, idx) => ({
      text: c.name === txData.category ? `✓ ${c.name}` : c.name,
      callback_data: `sc:${colCode}:${docId}:${idx}`,
    }));
    const rows = chunkButtons(buttons, 2);
    rows.push([{ text: '« Back', callback_data: `bk:${colCode}:${docId}` }]);
    await answerTelegramCallback(callbackQuery.id);
    await editTelegramMessage(
      chatId,
      messageId,
      `📂 <b>Category ရွေးချယ်ပါ</b> (${txData.title}):`,
      { inline_keyboard: rows }
    );
    return;
  }

  if (action === 'w') {
    const buttons = walletList.slice(0, 12).map((w, idx) => ({
      text: w.id === txData.walletId ? `✓ ${w.label}` : w.label,
      callback_data: `sw:${colCode}:${docId}:${idx}`,
    }));
    const rows = chunkButtons(buttons, 2);
    rows.push([{ text: '« Back', callback_data: `bk:${colCode}:${docId}` }]);
    await answerTelegramCallback(callbackQuery.id);
    await editTelegramMessage(
      chatId,
      messageId,
      `💳 <b>Wallet ရွေးချယ်ပါ</b> (${txData.title}):`,
      { inline_keyboard: rows }
    );
    return;
  }

  let updatedCategory = String(txData.category || '');
  let updatedWalletLabel = currentWalletLabel;

  if (action === 'sc') {
    const idx = Number(parts[3]);
    const picked = typedCategories[idx];
    if (picked) {
      updatedCategory = picked.name;
      await txRef.update({ category: picked.name });
      await answerTelegramCallback(callbackQuery.id, `Category: ${picked.name}`);
    } else {
      await answerTelegramCallback(callbackQuery.id);
    }
  } else if (action === 'sw') {
    const idx = Number(parts[3]);
    const picked = walletList[idx];
    if (picked) {
      updatedWalletLabel = picked.label;
      await txRef.update({ walletId: picked.id });
      await answerTelegramCallback(callbackQuery.id, `Wallet: ${picked.label}`);
    } else {
      await answerTelegramCallback(callbackQuery.id);
    }
  } else {
    await answerTelegramCallback(callbackQuery.id);
  }

  const budgetAlert =
    txType === 'expense'
      ? await getBudgetAlertText(userRef, updatedCategory, String(txData.date || ''), currency)
      : '';

  await editTelegramMessage(
    chatId,
    messageId,
    buildTxSummaryText({
      type: txType,
      title: String(txData.title || ''),
      amount: Number(txData.amount) || 0,
      currency,
      category: updatedCategory,
      walletLabel: updatedWalletLabel,
      date: String(txData.date || ''),
      budgetAlert,
    }),
    buildMainTxKeyboard(colCode, docId)
  );
}

async function handleBalance(chatId: number, uid: string): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection('users').doc(uid);
  const [userSnap, walletsSnap, incomesSnap, expensesSnap, transfersSnap, loansSnap] = await Promise.all([
    userRef.get(),
    userRef.collection('wallets').get(),
    userRef.collection('incomes').get(),
    userRef.collection('expenses').get(),
    userRef.collection('transfers').get(),
    userRef.collection('loans').get(),
  ]);

  if (walletsSnap.empty) {
    await sendTelegramMessage(chatId, '💳 Wallet မရှိသေးပါ။ App ထဲတွင် Wallet အရင်ဖန်တီးပါ။');
    return;
  }

  const currency = (userSnap.data()?.currency as string) || 'MMK';
  const defaultWalletId = walletsSnap.docs[0].id;
  const balances = new Map<string, number>();

  walletsSnap.forEach((doc) => {
    const w = doc.data();
    balances.set(doc.id, Number(w.initialBalance) || 0);
  });

  const resolveWalletId = (rawId: unknown): string => {
    if (typeof rawId === 'string' && balances.has(rawId)) return rawId;
    return defaultWalletId;
  };

  incomesSnap.forEach((doc) => {
    const item = doc.data();
    const wId = resolveWalletId(item.walletId);
    balances.set(wId, (balances.get(wId) || 0) + (Number(item.amount) || 0));
  });

  expensesSnap.forEach((doc) => {
    const item = doc.data();
    const wId = resolveWalletId(item.walletId);
    balances.set(wId, (balances.get(wId) || 0) - (Number(item.amount) || 0));
  });

  transfersSnap.forEach((doc) => {
    const t = doc.data();
    const amt = Number(t.amount) || 0;
    if (t.fromWalletId && balances.has(t.fromWalletId)) {
      balances.set(t.fromWalletId, (balances.get(t.fromWalletId) || 0) - amt);
    }
    if (t.toWalletId && balances.has(t.toWalletId)) {
      balances.set(t.toWalletId, (balances.get(t.toWalletId) || 0) + amt);
    }
  });

  loansSnap.forEach((doc) => {
    const loan = doc.data();
    const wId = resolveWalletId(loan.walletId);
    const amt = Number(loan.amount) || 0;
    if (loan.type === 'lent') {
      balances.set(wId, (balances.get(wId) || 0) - amt);
    } else if (loan.type === 'borrowed') {
      balances.set(wId, (balances.get(wId) || 0) + amt);
    }

    if (Array.isArray(loan.repayments)) {
      for (const rep of loan.repayments) {
        const repWId = resolveWalletId(rep?.walletId);
        const repAmt = Number(rep?.amount) || 0;
        if (loan.type === 'lent') {
          balances.set(repWId, (balances.get(repWId) || 0) + repAmt);
        } else if (loan.type === 'borrowed') {
          balances.set(repWId, (balances.get(repWId) || 0) - repAmt);
        }
      }
    }
  });

  let total = 0;
  const lines: string[] = ['<b>💳 Wallet Balances</b>', ''];
  walletsSnap.forEach((doc) => {
    const w = doc.data();
    const bal = balances.get(doc.id) || 0;
    total += bal;
    const rawName = typeof w.name === 'string' && w.name.trim() ? w.name.trim() : '';
    const label = rawName || WALLET_LABELS[String(w.type || '')] || (w.type as string) || 'Wallet';
    lines.push(`• <b>${label}:</b> ${formatMoney(bal, currency)}`);
  });
  lines.push('', `<b>စုစုပေါင်း:</b> ${formatMoney(total, currency)}`);

  await sendTelegramMessage(chatId, lines.join('\n'));
}

async function handleSummary(chatId: number, uid: string): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection('users').doc(uid);
  const currentMonth = getYangonDateString().slice(0, 7); // YYYY-MM

  const [userSnap, incomesSnap, expensesSnap, loansSnap] = await Promise.all([
    userRef.get(),
    userRef.collection('incomes').where('date', '>=', `${currentMonth}-01`).get(),
    userRef.collection('expenses').where('date', '>=', `${currentMonth}-01`).get(),
    userRef.collection('loans').get(),
  ]);

  const currency = (userSnap.data()?.currency as string) || 'MMK';
  let totalIncome = 0;
  let totalExpense = 0;

  incomesSnap.forEach((doc) => {
    const d = doc.data();
    if (typeof d.date === 'string' && d.date.startsWith(currentMonth)) {
      totalIncome += Number(d.amount) || 0;
    }
  });

  expensesSnap.forEach((doc) => {
    const d = doc.data();
    if (typeof d.date === 'string' && d.date.startsWith(currentMonth)) {
      totalExpense += Number(d.amount) || 0;
    }
  });

  let activeLoans = 0;
  loansSnap.forEach((doc) => {
    if (doc.data().status !== 'completed') activeLoans += 1;
  });

  const net = totalIncome - totalExpense;
  const text = [
    `<b>📊 ${currentMonth} လစဉ်အနှစ်ချုပ်</b>`,
    '',
    `• ဝင်ငွေ: +${formatMoney(totalIncome, currency)}`,
    `• အသုံးစရိတ်: -${formatMoney(totalExpense, currency)}`,
    `• လက်ကျန်: <b>${formatMoney(net, currency)}</b>`,
    `• မကြေသေးသော ချေးငွေ: ${activeLoans} ခု`,
  ].join('\n');

  await sendTelegramMessage(chatId, text);
}

async function handleBudgets(chatId: number, uid: string): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection('users').doc(uid);
  const currentMonth = getYangonDateString().slice(0, 7);

  const [userSnap, budgetsSnap, expensesSnap] = await Promise.all([
    userRef.get(),
    userRef.collection('budgets').get(),
    userRef.collection('expenses').where('date', '>=', `${currentMonth}-01`).get(),
  ]);

  if (budgetsSnap.empty) {
    await sendTelegramMessage(chatId, '📊 ဘတ်ဂျက် မသတ်မှတ်ရသေးပါ။ NgweNote App ထဲတွင် ထည့်သွင်းနိုင်ပါသည်။');
    return;
  }

  const currency = (userSnap.data()?.currency as string) || 'MMK';
  const spentByCategory = new Map<string, number>();

  expensesSnap.forEach((doc) => {
    const d = doc.data();
    if (typeof d.date === 'string' && d.date.startsWith(currentMonth) && typeof d.category === 'string') {
      spentByCategory.set(d.category, (spentByCategory.get(d.category) || 0) + (Number(d.amount) || 0));
    }
  });

  const lines: string[] = [`<b>📊 ${currentMonth} ဘတ်ဂျက် အခြေအနေ</b>`, ''];
  budgetsSnap.forEach((doc) => {
    const b = doc.data();
    const category = String(b.category || '');
    const limit = Number(b.monthlyLimit) || 0;
    const spent = spentByCategory.get(category) || 0;
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const icon = pct >= 100 ? '🔴' : pct >= 80 ? '🟠' : '🟢';
    lines.push(`${icon} <b>${category}:</b> ${formatMoney(spent, currency)} / ${formatMoney(limit, currency)} (${pct}%)`);
  });

  await sendTelegramMessage(chatId, lines.join('\n'));
}

async function handleGoals(chatId: number, uid: string): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection('users').doc(uid);
  const [userSnap, goalsSnap] = await Promise.all([
    userRef.get(),
    userRef.collection('savingsGoals').get(),
  ]);

  if (goalsSnap.empty) {
    await sendTelegramMessage(chatId, '🎯 စုငွေရည်မှန်းချက် မရှိသေးပါ။ NgweNote App ထဲတွင် ထည့်သွင်းနိုင်ပါသည်။');
    return;
  }

  const currency = (userSnap.data()?.currency as string) || 'MMK';
  const lines: string[] = ['<b>🎯 စုငွေ ရည်မှန်းချက်များ</b>', ''];

  goalsSnap.forEach((doc) => {
    const g = doc.data();
    const current = Number(g.currentAmount) || 0;
    const target = Number(g.targetAmount) || 0;
    const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const icon = current >= target ? '✅' : '🎯';
    const dueText = g.targetDate ? ` · ${g.targetDate}` : '';
    lines.push(`${icon} <b>${g.title}:</b> ${formatMoney(current, currency)} / ${formatMoney(target, currency)} (${pct}%)${dueText}`);
  });

  await sendTelegramMessage(chatId, lines.join('\n'));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
    if (incomingSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized webhook request' });
    }
  }

  try {
    const update = req.body as TelegramUpdate;

    if (update?.callback_query) {
      await handleCallbackQuery(update.callback_query);
      return res.status(200).json({ ok: true });
    }

    const message = update?.message;
    const text = message?.text?.trim();
    const chatId = message?.chat?.id;

    if (!chatId || !text) {
      return res.status(200).json({ ok: true });
    }

    if (text === '/start') {
      await sendTelegramMessage(
        chatId,
        '👋 <b>NgweNote Bot</b> မှ ကြိုဆိုပါတယ်!\n\nApp ထဲမှ Profile → Telegram Link code ကိုယူပြီး <code>/link CODE</code> ဖြင့် ချိတ်ဆက်နိုင်ပါတယ်။\n\n' +
          HELP_TEXT
      );
      return res.status(200).json({ ok: true });
    }

    if (text.startsWith('/start ') || text.startsWith('/link ')) {
      const code = text.split(/\s+/)[1] || '';
      await handleLinkCode(chatId, message.from?.username, code);
      return res.status(200).json({ ok: true });
    }

    if (text === '/help') {
      await sendTelegramMessage(chatId, HELP_TEXT);
      return res.status(200).json({ ok: true });
    }

    const uid = await getLinkedUid(chatId);
    if (!uid) {
      await sendTelegramMessage(
        chatId,
        '🔗 Account မချိတ်ဆက်ရသေးပါ။ NgweNote App မှ code ယူပြီး <code>/link CODE</code> ဖြင့် ချိတ်ဆက်ပါ။'
      );
      return res.status(200).json({ ok: true });
    }

    if (text === '/unlink') {
      const db = getAdminDb();
      await Promise.all([
        db.collection('telegramUsers').doc(String(chatId)).delete(),
        db
          .collection('users')
          .doc(uid)
          .set(
            {
              telegramChatId: FieldValue.delete(),
              telegramUsername: FieldValue.delete(),
            },
            { merge: true }
          ),
      ]);
      await sendTelegramMessage(chatId, '🔓 NgweNote account ချိတ်ဆက်မှု ဖြုတ်ပြီးပါပြီ။');
      return res.status(200).json({ ok: true });
    }

    if (text === '/balance') {
      await handleBalance(chatId, uid);
      return res.status(200).json({ ok: true });
    }

    if (text === '/summary') {
      await handleSummary(chatId, uid);
      return res.status(200).json({ ok: true });
    }

    if (text === '/budgets') {
      await handleBudgets(chatId, uid);
      return res.status(200).json({ ok: true });
    }

    if (text === '/goals') {
      await handleGoals(chatId, uid);
      return res.status(200).json({ ok: true });
    }

    // Parse transaction (/expense, /income, -5000 Coffee #food @kbz, +100000 Bonus, 5000 Coffee)
    const db = getAdminDb();
    const userRef = db.collection('users').doc(uid);
    const [userSnap, catsSnap, walletsSnap] = await Promise.all([
      userRef.get(),
      userRef.collection('categories').get(),
      userRef.collection('wallets').get(),
    ]);

    const categories: CategoryHint[] = catsSnap.docs.map((d) => ({
      name: String(d.data().name || ''),
      type: d.data().type === 'income' ? 'income' : 'expense',
    }));

    const walletHints: WalletHint[] = walletsSnap.docs.map((d) => ({
      id: d.id,
      type: String(d.data().type || ''),
      label: formatWalletDisplay(d.data()),
    }));

    const parsed = parseQuickTransaction(text, categories, walletHints);
    if (!parsed) {
      await sendTelegramMessage(
        chatId,
        '🤔 စာသားကို နားမလည်လိုက်ပါ။ ဥပမာ- <code>/expense 5000 Coffee</code> (သို့) <code>-5000 Coffee #food @kbz</code> လို့ ရိုက်ထည့်ကြည့်ပါ။'
      );
      return res.status(200).json({ ok: true });
    }

    const currency = (userSnap.data()?.currency as string) || 'MMK';
    const selectedWallet = walletHints.find((w) => w.id === parsed.walletId) || walletHints[0];
    const dateStr = getYangonDateString();
    const collectionName = parsed.type === 'income' ? 'incomes' : 'expenses';
    const colCode: 'i' | 'e' = parsed.type === 'income' ? 'i' : 'e';

    const docRef = await userRef.collection(collectionName).add({
      title: parsed.title,
      amount: parsed.amount,
      category: parsed.category,
      date: dateStr,
      ...(selectedWallet ? { walletId: selectedWallet.id } : {}),
      note: parsed.note ? `${parsed.note} (via Telegram)` : 'via Telegram',
      createdAt: new Date().toISOString(),
    });

    const budgetAlert =
      parsed.type === 'expense'
        ? await getBudgetAlertText(userRef, parsed.category, dateStr, currency)
        : '';

    await sendTelegramMessage(
      chatId,
      buildTxSummaryText({
        type: parsed.type,
        title: parsed.title,
        amount: parsed.amount,
        currency,
        category: parsed.category,
        walletLabel: selectedWallet?.label,
        date: dateStr,
        budgetAlert,
      }),
      'HTML',
      buildMainTxKeyboard(colCode, docRef.id)
    );

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('telegram-webhook error:', error);
    return res.status(200).json({ ok: true });
  }
}
