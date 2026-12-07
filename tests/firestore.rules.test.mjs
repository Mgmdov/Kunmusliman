// Тесты правил Firestore. Запуск: npm run test:rules (нужны Java и firebase-tools).
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const FV = firebase.firestore.FieldValue;
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'kunmusliman-rules-test',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
});
after(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
});

const user = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'password' } }).firestore();
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

const lb = (o = {}) => ({
  name: 'Ahmad',
  avatar: '👤',
  xp: 10,
  stars: 1,
  khatms: 0,
  streak: 2,
  level: 1,
  cards: 0,
  zikr: 5,
  pages: 3,
  hidden: false,
  ...o,
});

// ---------- users ----------
test('users: владелец читает и пишет, чужой — нет', async () => {
  await assertSucceeds(user('a').collection('users').doc('a').set({ xp: 1 }));
  await assertSucceeds(user('a').collection('users').doc('a').get());
  await assertFails(user('b').collection('users').doc('a').get());
  await assertFails(user('b').collection('users').doc('a').set({ xp: 9999 }));
  await assertFails(guest().collection('users').doc('a').get());
});

// ---------- leaderboard ----------
test('leaderboard: своя запись с валидными данными', async () => {
  const db = user('a');
  await assertSucceeds(
    db
      .collection('leaderboard')
      .doc('a')
      .set({ ...lb(), ts: FV.serverTimestamp() }, { merge: true }),
  );
  await assertSucceeds(user('b').collection('leaderboard').orderBy('xp', 'desc').limit(50).get());
});
test('leaderboard: нельзя писать за другого', async () => {
  await assertFails(user('b').collection('leaderboard').doc('a').set(lb()));
});
test('leaderboard: HTML, email и абсурдные числа отклоняются', async () => {
  const ref = user('a').collection('leaderboard').doc('a');
  await assertFails(ref.set(lb({ name: '<img src=x onerror=alert(1)>' })));
  await assertFails(ref.set(lb({ name: 'user@gmail.com' })));
  await assertFails(ref.set(lb({ xp: 1e12 })));
  await assertFails(ref.set(lb({ xp: -5 })));
  await assertFails(ref.set(lb({ name: 'x'.repeat(41) })));
});
test('leaderboard: гость не читает', async () => {
  await assertFails(guest().collection('leaderboard').get());
});

// ---------- nicknames ----------
test('nicknames: занять, повторно занять чужой нельзя, освободить свой', async () => {
  await assertSucceeds(user('a').collection('nicknames').doc('ahmad').set({ uid: 'a', nick: 'Ahmad' }));
  await assertFails(user('b').collection('nicknames').doc('ahmad').set({ uid: 'b', nick: 'Ahmad' }));
  await assertFails(user('b').collection('nicknames').doc('ahmad').delete());
  await assertSucceeds(user('a').collection('nicknames').doc('ahmad').delete());
});
test('nicknames: анонимный пользователь не занимает ник', async () => {
  await assertFails(anon('z').collection('nicknames').doc('zz').set({ uid: 'z', nick: 'zz' }));
});

// ---------- friends ----------
test('friends: полный сценарий заявки и принятия (как в friends.js)', async () => {
  // a отправляет заявку b
  await assertSucceeds(
    user('a')
      .collection('users')
      .doc('b')
      .collection('friend_requests')
      .doc('a')
      .set({ from: 'a', name: 'A', avatar: '👤', ts: FV.serverTimestamp(), status: 'pending' }),
  );
  // b видит заявку
  await assertSucceeds(
    user('b').collection('users').doc('b').collection('friend_requests').where('status', '==', 'pending').get(),
  );
  // b принимает (batch из _frAcc)
  const db = user('b');
  const batch = db.batch();
  batch.set(db.collection('users').doc('b').collection('friends').doc('a'), { uid: 'a', ts: FV.serverTimestamp() });
  batch.set(db.collection('users').doc('a').collection('friends').doc('b'), { uid: 'b', ts: FV.serverTimestamp() });
  batch.delete(db.collection('users').doc('b').collection('friend_requests').doc('a'));
  await assertSucceeds(batch.commit());
});
test('friends: нельзя отправить заявку от чужого имени или с мусором', async () => {
  const req = user('c').collection('users').doc('b').collection('friend_requests');
  await assertFails(req.doc('a').set({ from: 'a', name: 'A', avatar: '👤', status: 'pending' }));
  await assertFails(req.doc('c').set({ from: 'c', name: 'x'.repeat(500), avatar: '👤', status: 'pending' }));
  await assertFails(req.doc('c').set({ from: 'c', name: 'C', avatar: '👤', status: 'accepted' }));
});
test('friends: нельзя добавить себя в друзья без заявки', async () => {
  await assertFails(user('c').collection('users').doc('a').collection('friends').doc('c').set({ uid: 'c' }));
  await assertFails(user('c').collection('users').doc('c').collection('friends').doc('a').set({ uid: 'a' }));
});
test('friends: чужие заявки не читаются', async () => {
  await assertFails(user('c').collection('users').doc('b').collection('friend_requests').get());
});

// ---------- group khatm ----------
const group = (o = {}) => ({
  name: 'Хатм',
  creator: 'a',
  maxMembers: 3,
  days: 30,
  status: 'open',
  memberOrder: ['a'],
  members: { a: { name: 'A', avatar: '👤', done: [] } },
  assign: {},
  created: Date.now(),
  deadline: new Date().toISOString(),
  ...o,
});

for (const col of ['khatm_groups', 'khatm_rooms']) {
  test(`${col}: создать, вступить, запустить, отметить страницу, выйти`, async () => {
    await assertSucceeds(user('a').collection(col).doc('111111').set(group()));
    // b вступает
    const join = { memberOrder: FV.arrayUnion('b') };
    join['members.b'] = { name: 'B', avatar: '👤', done: [] };
    await assertSucceeds(user('b').collection(col).doc('111111').update(join));
    // b запускает хатм
    await assertSucceeds(
      user('b')
        .collection(col)
        .doc('111111')
        .update({
          status: 'active',
          assign: { a: [{ s: 1, e: 302 }], b: [{ s: 303, e: 604 }] },
          startedAt: Date.now(),
        }),
    );
    // b отмечает свою страницу
    await assertSucceeds(
      user('b')
        .collection(col)
        .doc('111111')
        .update({ 'members.b.done': FV.arrayUnion(303) }),
    );
    // b выходит
    const leave = { memberOrder: FV.arrayRemove('b'), 'members.b': FV.delete(), assign: { a: [{ s: 1, e: 604 }] } };
    await assertSucceeds(user('b').collection(col).doc('111111').update(leave));
  });

  test(`${col}: нельзя трогать чужой прогресс, чужих участников, создателя`, async () => {
    await seed((db) =>
      db
        .collection(col)
        .doc('222222')
        .set(group({ memberOrder: ['a', 'b'], members: { a: { done: [] }, b: { done: [] } } })),
    );
    await assertFails(
      user('b')
        .collection(col)
        .doc('222222')
        .update({ 'members.a.done': FV.arrayUnion(1) }),
    );
    await assertFails(
      user('b')
        .collection(col)
        .doc('222222')
        .update({ memberOrder: FV.arrayRemove('a') }),
    );
    await assertFails(user('b').collection(col).doc('222222').update({ creator: 'b' }));
    await assertFails(user('c').collection(col).doc('222222').update({ status: 'done' }));
    await assertFails(user('b').collection(col).doc('222222').delete());
    await assertSucceeds(user('a').collection(col).doc('222222').delete());
  });

  test(`${col}: нельзя вступить в запущенную или полную группу`, async () => {
    await seed((db) =>
      db
        .collection(col)
        .doc('333333')
        .set(group({ status: 'active' })),
    );
    await seed((db) =>
      db
        .collection(col)
        .doc('444444')
        .set(group({ maxMembers: 2, memberOrder: ['a', 'b'], members: { a: {}, b: {} } })),
    );
    for (const code of ['333333', '444444']) {
      const join = { memberOrder: FV.arrayUnion('c') };
      join['members.c'] = { name: 'C', avatar: '👤', done: [] };
      await assertFails(user('c').collection(col).doc(code).update(join));
    }
  });

  test(`${col}: нельзя создать группу за другого или на 1000 человек`, async () => {
    await assertFails(user('b').collection(col).doc('555555').set(group()));
    await assertFails(
      user('a')
        .collection(col)
        .doc('555555')
        .set(group({ maxMembers: 1000 })),
    );
    await assertFails(
      anon('z')
        .collection(col)
        .doc('555555')
        .set(group({ creator: 'z', memberOrder: ['z'] })),
    );
  });
}

test('прочие коллекции закрыты', async () => {
  await assertFails(user('a').collection('anything').doc('x').set({ a: 1 }));
  await assertFails(user('a').collection('anything').doc('x').get());
});
