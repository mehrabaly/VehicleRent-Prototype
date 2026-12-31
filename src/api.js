import { PGlite } from '@electric-sql/pglite';
import schema from './schema.sql?raw';
import auth from '../tests/auth.sql?raw';
import seed from '../tests/seed.sql?raw';
export const demo = true;
const db = new PGlite('idb://vehicle-rent-outline-v1');
export async function init() {
  if (!(await db.query("select to_regclass('vr.vehicles') as t")).rows[0].t)
    await db.exec(auth + schema + seed);
  await identity(sessionStorage.outlineDemo || '');
}
async function identity(id) {
  await db.query("select set_config('demo.uid',$1,false)", [id]);
  sessionStorage.outlineDemo = id;
}
export async function rpc(op, p) {
  return (await db.query('select public.rental($1,$2) as result', [op, p]))
    .rows[0].result;
}
export async function account(op, p) {
  if (op === 'logout') return identity('');
  if (op === 'register')
    await db.query(
      'insert into auth.users(id,email) values(gen_random_uuid(),$1)',
      [p.email],
    );
  let r = await db.query('select id from auth.users where email=$1', [p.email]);
  if (!r.rows.length)
    throw Error('Choose a sample role or create a demo account.');
  await identity(r.rows[0].id);
}
