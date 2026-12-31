import { PGlite } from '@electric-sql/pglite';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('Office and customer transactions', async (t) => {
  const db = new PGlite();
  for (let file of ['tests/auth.sql', 'src/schema.sql', 'tests/seed.sql'])
    await db.exec(fs.readFileSync(file, 'utf8'));
  const login = async (i) =>
    db.exec("set demo.uid='00000000-0000-4000-8000-00000000000" + i + "'");
  const rpc = async (op, p = {}) =>
    (await db.query('select public.rental($1,$2) as x', [op, p])).rows[0].x;
  const dt = (i) =>
    new Date(Date.now() + 18000000 + i * 60000).toISOString().slice(0, 16);
  const period = { a: dt(-1), z: dt(1440), vid: 3, cid: 1 };
  const read = () => rpc('read', period);
  await t.test('guest privacy', async () => {
    assert.equal((await read()).people, null);
    await assert.rejects(rpc('book', period));
  });
  await login(3);
  let id = await rpc('book', period),
    second = await rpc('book', period);
  await t.test('own records only', async () => {
    assert.equal((await read()).people.length, 1);
    await assert.rejects(rpc('book', { ...period, cid: 2 }));
    await assert.rejects(rpc('confirm', { id }));
  });
  await login(2);
  await t.test('staff restrictions and overlap', async () => {
    await assert.rejects(rpc('delete', { id: 6 }));
    await rpc('confirm', { id });
    await assert.rejects(rpc('confirm', { id: second }));
    await assert.rejects(
      rpc('service', {
        ...period,
        kind: 'Oil',
        provider: 'City',
        notes: 'oil',
        amount: 1,
      }),
    );
  });
  const trip = async () => (await read()).trips.find((x) => x.id === id);
  await t.test('agreement, mileage rollback and fees', async () => {
    assert.equal((await trip()).fee, 24000);
    let issue = { id, a: dt(0), km: 10500, fuel: 80, notes: 'Clean' };
    await assert.rejects(rpc('out', issue));
    await rpc('agree', { id, terms: 'Full tank' });
    await rpc('out', issue);
    await assert.rejects(rpc('back', { ...issue, km: 1, extra: 0 }));
    await assert.rejects(rpc('back', { ...issue, extra: 300 }));
    await rpc('back', { ...issue, km: 10600, extra: 300, reason: 'Fuel' });
    assert.equal((await trip()).balance, 24300);
  });
  await t.test('payments and deposit', async () => {
    let p = {
      id,
      kind: 'Deposit',
      method: 'Cash',
      amount: 100,
      token: crypto.randomUUID(),
      day: dt(0).slice(0, 10),
    };
    await rpc('pay', p);
    await assert.rejects(rpc('pay', p));
    assert.equal((await trip()).balance, 24300);
    await assert.rejects(
      rpc('pay', {
        ...p,
        kind: 'Rent',
        amount: 24301,
        token: crypto.randomUUID(),
      }),
    );
    await rpc('pay', { ...p, kind: 'Rent', token: crypto.randomUUID() });
    assert.equal((await trip()).balance, 24200);
  });
  await t.test('maintenance posts once', async () => {
    let mid = await rpc('service', {
      ...period,
      kind: 'Oil',
      provider: 'City',
      notes: 'oil',
      amount: 1200,
    });
    await rpc('start', { id: mid });
    assert.equal((await read()).cars[2].free, false);
    await rpc('finish', { id: mid, notes: 'done', amount: 1000 });
    await assert.rejects(rpc('finish', { id: mid, notes: 'done', amount: 1 }));
    assert.equal(
      (await read()).costs.find((x) => x.service === mid).amount,
      1000,
    );
  });
  await login(1);
  await t.test('history and inactive users', async () => {
    await assert.rejects(rpc('delete', { id: 3 }));
    await rpc('access', {
      email: 'staff@example.test',
      access: 'Staff',
      active: false,
    });
    await login(2);
    await assert.rejects(read());
  });
  await db.close();
});
