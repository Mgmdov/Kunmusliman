'use strict';

const {isDeepStrictEqual} = require('node:util');

function approvedOpening(raw, knownCards) {
  if (!raw || typeof raw !== 'object' ||
      Object.keys(raw).sort().join(',') !== 'balance,cards,reviewId,uid' ||
      typeof raw.uid !== 'string' || !/^server-pilot-fixture-[a-z0-9]{1,24}$/.test(raw.uid) ||
      typeof raw.reviewId !== 'string' || !/^review-[a-z0-9-]{1,40}$/.test(raw.reviewId) ||
      !Number.isSafeInteger(raw.balance) || raw.balance < 0 ||
      !raw.cards || Object.getPrototypeOf(raw.cards) !== Object.prototype) {
    throw new TypeError('Invalid reviewed opening');
  }
  const cards = Object.entries(raw.cards);
  if (cards.some(([id, n]) => !/^[a-zA-Z0-9_-]{1,60}$/.test(id) || !knownCards.has(id) || !Number.isSafeInteger(n) || n < 1)) {
    throw new TypeError('Unknown card or invalid quantity');
  }
  return {reviewId:raw.reviewId,balance:raw.balance,cards:Object.fromEntries(cards)};
}

// Rehearsal only. Never interprets a legacy client balance as proof of earned rewards.
async function rehearseMigration({app,getFirestore,knownCards,reviewed}) {
  if (app?.options?.projectId !== 'demo-kun-privacy' ||
      process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8183') throw new Error('Emulator required');
  const opening = approvedOpening(reviewed, knownCards);
  const db = getFirestore(app);
  const wallet = db.collection('reward_wallets_v2').doc(reviewed.uid);
  const record = db.collection('reward_migration_rehearsal').doc(reviewed.uid);
  return db.runTransaction(async tx => {
    const [existing, approval] = await Promise.all([tx.get(wallet),tx.get(record)]);
    if (approval.exists) {
      if (!existing.exists || !isDeepStrictEqual(approval.data(),opening)) throw new Error('Migration conflict');
      return 'already-migrated';
    }
    if (existing.exists) throw new Error('Wallet exists without migration receipt');
    tx.create(wallet,{enabled:true,balance:opening.balance,cards:opening.cards,nextOpenAt:0});
    tx.create(record,opening);
    return 'migrated';
  });
}
module.exports = {rehearseMigration};
