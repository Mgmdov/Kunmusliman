'use strict';

const DEMO_PROJECT = 'demo-kun-privacy';
const DEMO_HOST = '127.0.0.1:8183';
const STARTING_STARS = 600;

// This fixture is never a migration. It takes no balance, cards or legacy profile data.
async function provisionDemoWallet({app, getFirestore, uid}) {
  if (app?.options?.projectId !== DEMO_PROJECT || process.env.FIRESTORE_EMULATOR_HOST !== DEMO_HOST) {
    throw new Error('A local test project is required');
  }
  if (typeof uid !== 'string' || !/^server-pilot-fixture(?:-[a-z0-9]{1,24})?$/.test(uid)) {
    throw new Error('A synthetic test account is required');
  }
  const db = getFirestore(app);
  const wallet = db.collection('reward_wallets_v2').doc(uid);
  return db.runTransaction(async tx => {
    const existing = await tx.get(wallet);
    if (existing.exists) return false;
    tx.create(wallet, {enabled:true,balance:STARTING_STARS,cards:{},nextOpenAt:0});
    return true;
  });
}
module.exports = {provisionDemoWallet};
