// Idempotent School portal demo seed (run after seed.mjs). Additive: it never resets anything.
//   node seed-school.mjs
// Creates: "Greenfield Demo School" (admin + teacher, Class 4B and Class 6A, the Sample family children
// plus four extra learners), and "Riverside Demo Academy" (its own admin, one class with Nia) to prove isolation.
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { loadEnv } from './lib/env.mjs';

export const SCHOOL_ADMIN = 'school-admin@example.com';
export const TEACHER = 'teacher@example.com';
export const OTHER_ADMIN = 'other-school-admin@example.com';
export const SCHOOL_FAMILY = 'school-family@example.com';

const stableId = (...parts) => {
  const h = createHash('sha1').update('kudicubs-seed:' + parts.join(':')).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const daysAgo = (n, extraMin = 0) => new Date(Date.now() - n * 864e5 + extraMin * 6e4).toISOString();
const must = (label, { error, data }) => { if (error) throw new Error(`${label}: ${error.message}`); return data; };

// Extra learners (nickname only). plays: [mission, outcome, days ago]
const EXTRA = [
  { n: 'Esi', band: 'b7_9', cls: '4B', plays: [['m_7_9_birthday_party', 'retry', 2], ['m_7_9_birthday_party', 'retry', 2], ['m_7_9_birthday_party', 'success', 1], ['m_7_9_lemonade', 'success', 1], ['m_7_9_toy_shop', 'left', 0]] },
  { n: 'Kwame', band: 'b7_9', cls: '4B', plays: [['m_7_9_birthday_party', 'success', 20], ['m_7_9_pizza_festival', 'success', 19]] },
  { n: 'Abena', band: 'b10_12', cls: '6A', plays: [['m_10_12_clothing_brand', 'retry', 3], ['m_10_12_clothing_brand', 'retry', 3], ['m_10_12_clothing_brand', 'left', 2], ['m_10_12_business_island', 'success', 1]] },
  { n: 'Yaw', band: 'b10_12', cls: '6A', consent: false, plays: [['m_10_12_keep_running', 'success', 1]] },
];

const env = loadEnv();
const db = createClient(env.url, env.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function allUsers() {
  const out = []; let page = 1;
  for (;;) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    out.push(...data.users);
    if (data.users.length < 200) return out;
    page++;
  }
}
const users = await allUsers();
async function ensureUser(email) {
  const found = users.find((u) => u.email === email);
  if (found) return found.id;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  return data.user.id;
}
const childId = (owner, nick) => stableId(owner, nick);

const adminId = await ensureUser(SCHOOL_ADMIN);
const teacherId = await ensureUser(TEACHER);
const otherId = await ensureUser(OTHER_ADMIN);
const famId = await ensureUser(SCHOOL_FAMILY);
// school staff are not families: drop the auto-created parent row (the family account keeps its own)
must('staff parent rows', await db.from('parents').delete().in('id', [adminId, teacherId, otherId]));
must('family consent', await db.from('parents').update({ region: 'gh', consented_at: daysAgo(10) }).eq('id', famId));

const S1 = stableId('school', 'greenfield');
const S2 = stableId('school', 'riverside');
must('schools', await db.from('schools').upsert([
  { id: S1, name: 'Greenfield Demo School', region: 'gh', details_confirmed_at: daysAgo(30) },
  { id: S2, name: 'Riverside Demo Academy', region: 'uk', details_confirmed_at: daysAgo(12) },
]));
must('staff', await db.from('school_staff').upsert([
  { school_id: S1, user_id: adminId, email: SCHOOL_ADMIN, display_name: 'Ms Mensah', role: 'admin' },
  { school_id: S1, user_id: teacherId, email: TEACHER, display_name: 'Mr Owusu', role: 'teacher' },
  { school_id: S2, user_id: otherId, email: OTHER_ADMIN, display_name: 'Mrs Clarke', role: 'admin' },
]));
const C4B = stableId('class', 'greenfield', '4B');
const C6A = stableId('class', 'greenfield', '6A');
const C3R = stableId('class', 'riverside', '3R');
must('classes', await db.from('classes').upsert([
  { id: C4B, school_id: S1, name: 'Class 4B', year_group: 'Year 4' },
  { id: C6A, school_id: S1, name: 'Class 6A', year_group: 'Year 6' },
  { id: C3R, school_id: S2, name: 'Class 3R', year_group: 'Year 3' },
]));
must('assignments', await db.from('class_teachers').upsert([{ class_id: C4B, school_id: S1, user_id: teacherId }, { class_id: C3R, school_id: S2, user_id: otherId }]));
must('unassign teacher from 6A', await db.from('class_teachers').delete().eq('class_id', C6A).eq('user_id', teacherId));

// extra learners under the school family
const missionIds = new Set(must('missions', await db.from('missions').select('id')).map((m) => m.id));
const enrol = [];
for (const e of EXTRA) {
  const id = childId(SCHOOL_FAMILY, e.n);
  must('child', await db.from('child_profiles').upsert({ id, parent_id: famId, nickname: e.n, age_band: e.band, region: 'gh', deleted_at: null }));
  must('clear attempts', await db.from('mission_attempts').delete().eq('child_id', id));
  const rows = e.plays.map(([m, outcome, ago], i) => {
    if (!missionIds.has(m)) throw new Error('unknown mission ' + m);
    return { id: stableId(SCHOOL_FAMILY, e.n, 'attempt', i), child_id: id, mission_id: m, outcome, started_at: daysAgo(ago, -10), finished_at: outcome === 'left' ? null : daysAgo(ago) };
  });
  must('attempts', await db.from('mission_attempts').insert(rows));
  enrol.push({ class_id: e.cls === '4B' ? C4B : C6A, child_id: id, guardian_consent_at: e.consent === false ? null : daysAgo(14) });
}
// the existing demo children (Sample family from seed.mjs)
for (const [nick, cls] of [['Ama', C4B], ['Kofi', C4B], ['Zara', C6A], ['Tobi', C6A]]) {
  enrol.push({ class_id: cls, child_id: childId('parent@example.com', nick), guardian_consent_at: daysAgo(14) });
}
enrol.push({ class_id: C3R, child_id: childId('parent2@example.com', 'Nia'), guardian_consent_at: daysAgo(14) });
must('unlink', await db.from('class_learners').delete().in('child_id', enrol.map((r) => r.child_id)));
must('enrol', await db.from('class_learners').insert(enrol));
console.log(`school seed ok: 2 schools, 3 classes, ${enrol.length} learners (run seed.mjs first for the Sample family)`);
