'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const DB_FILE = process.env.SQLITE_FILE || path.join(ROOT, 'data', 'pichanga.sqlite');
const LEGACY_FILE = process.env.LEGACY_DATA_FILE || path.join(ROOT, 'data', 'db.json');
const MIGRATION_FILE = path.join(ROOT, 'migrations', '001_init.sql');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA synchronous = NORMAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec(fs.readFileSync(MIGRATION_FILE, 'utf8'));
const playerCols = db.prepare('PRAGMA table_info(players)').all().map(r=>r.name);
if (!playerCols.includes('baseline_no_shows')) db.exec('ALTER TABLE players ADD COLUMN baseline_no_shows INTEGER NOT NULL DEFAULT 0');
const accountCols = db.prepare('PRAGMA table_info(accounts)').all().map(r=>r.name);
if (!accountCols.includes('reset_token_hash')) db.exec('ALTER TABLE accounts ADD COLUMN reset_token_hash TEXT');
if (!accountCols.includes('reset_expires_at')) db.exec('ALTER TABLE accounts ADD COLUMN reset_expires_at INTEGER');

function nowIso() { return new Date().toISOString(); }
function id(prefix='id') { return `${prefix}_${crypto.randomBytes(8).toString('hex')}`; }
function bool(v) { return v ? 1 : 0; }
function one(sql, ...params) { return db.prepare(sql).get(...params); }
function all(sql, ...params) { return db.prepare(sql).all(...params); }
function run(sql, ...params) { return db.prepare(sql).run(...params); }
function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const out = fn(); db.exec('COMMIT'); return out; }
  catch (err) { try { db.exec('ROLLBACK'); } catch {} throw err; }
}
function metaGet(key) { return one('SELECT value FROM app_meta WHERE key=?', key)?.value ?? null; }
function metaSet(key, value) { run('INSERT INTO app_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, String(value)); }

function normalizePhone(value='') { return String(value).replace(/\D/g, '').slice(-9); }
function cleanText(value='', max=100) { return String(value ?? '').trim().replace(/\s+/g, ' ').slice(0,max); }
function nextPlayerCode() {
  const row = one("SELECT MAX(CAST(REPLACE(code,'JUG-','') AS INTEGER)) AS n FROM players");
  return `JUG-${String(Number(row?.n || 0)+1).padStart(4,'0')}`;
}

function ensureDefaultSeason() {
  let active = one('SELECT * FROM seasons WHERE active=1 ORDER BY starts_on DESC LIMIT 1');
  if (active) return active.id;
  const year = new Date().getFullYear();
  const seasonId = `season_${year}`;
  run('INSERT OR IGNORE INTO seasons(id,name,starts_on,ends_on,active,created_at) VALUES(?,?,?,?,1,?)', seasonId, `Temporada ${year}`, `${year}-01-01`, `${year}-12-31`, nowIso());
  run('UPDATE seasons SET active=CASE WHEN id=? THEN 1 ELSE 0 END', seasonId);
  return seasonId;
}

function importLegacyIfNeeded() {
  if (metaGet('legacy_imported') === '1') return;
  ensureDefaultSeason();
  if (!fs.existsSync(LEGACY_FILE)) { metaSet('legacy_imported','1'); return; }
  let legacy;
  try { legacy = JSON.parse(fs.readFileSync(LEGACY_FILE, 'utf8')); }
  catch { metaSet('legacy_imported','1'); return; }
  const count = Number(one('SELECT COUNT(*) n FROM players')?.n || 0) + Number(one('SELECT COUNT(*) n FROM matches')?.n || 0);
  if (count > 0) { metaSet('legacy_imported','1'); return; }
  const backupDir = path.join(ROOT, 'backups');
  fs.mkdirSync(backupDir, {recursive:true});
  fs.copyFileSync(LEGACY_FILE, path.join(backupDir, `db-legacy-${Date.now()}.json`));
  const activeSeason = ensureDefaultSeason();
  transaction(()=>{
    const s = legacy.settings || {};
    run(`UPDATE settings SET business_name=?, subtitle=?, location=?, whatsapp=?, payment_number=?, payment_method=?, payment_owner=?, updated_at=? WHERE id=1`,
      cleanText(s.businessName||'Pichanga SJL',60), cleanText(s.subtitle||'Comunidad de fútbol',60), cleanText(s.location||'San Juan de Lurigancho',120),
      String(s.whatsapp||'').replace(/\D/g,''), String(s.paymentNumber||'').replace(/\D/g,''), cleanText(s.paymentMethod||'Yape / Plin',30), cleanText(s.paymentOwner||'',80), nowIso());

    for (const p of legacy.players || []) {
      run(`INSERT INTO players(id,code,full_name,nickname,phone,preferred_position,uniform,trusted,public,baseline_attendance,baseline_goals,baseline_assists,baseline_rating,baseline_rating_count,baseline_no_shows,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        p.id||id('ply'), p.code||nextPlayerCode(), cleanText(p.fullName||p.nickname||'Jugador',80), cleanText(p.nickname||'Jugador',30), normalizePhone(p.phone), cleanText(p.preferredPosition||'Polifuncional',30),
        bool(p.uniform),bool(p.trusted),p.public===false?0:1,Number(p.attendance||0),Number(p.goals||0),Number(p.assists||0),Number(p.rating||0),Number(p.attendance||0),Number(p.noShows||0),p.createdAt||nowIso(),p.updatedAt||nowIso());
    }
    for (const a of legacy.accounts || []) {
      if (!one('SELECT 1 FROM players WHERE id=?',a.playerId)) continue;
      run(`INSERT INTO accounts(id,player_id,provider,provider_id,email,phone,salt,iterations,password_hash,profile_complete,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`, a.id||id('acc'),a.playerId,a.provider||'phone',a.providerId||null,cleanText(a.email||'',120)||null,normalizePhone(a.phone)||null,a.salt||null,Number(a.iterations||210000),a.hash||null,a.profileComplete===false?0:1,a.createdAt||nowIso(),a.updatedAt||nowIso());
    }
    for (const m of legacy.matches || []) {
      run(`INSERT INTO matches(id,season_id,title,court,date,time,location,price,capacity,status,published,cancellation_hours,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,m.id||id('mat'),activeSeason,cleanText(m.title||'Pichanga',70),Number(m.court||1),m.date||new Date().toISOString().slice(0,10),m.time||'20:00',cleanText(m.location||s.location||'San Juan de Lurigancho',120),Number(m.price||0),Number(m.capacity||14),m.status==='closed'?'closed':'open',m.published===false?0:1,4,m.createdAt||nowIso(),m.updatedAt||nowIso());
    }
    for (const r of legacy.registrations || []) {
      if (!one('SELECT 1 FROM matches WHERE id=?',r.matchId) || !one('SELECT 1 FROM players WHERE id=?',r.playerId)) continue;
      let teamId=null;
      if (r.type==='team') {
        teamId=id('team');
        run('INSERT INTO teams(id,name,captain_player_id,created_at,updated_at) VALUES(?,?,?,?,?)',teamId,cleanText(r.teamName||'Equipo',50),r.playerId,r.registeredAt||nowIso(),r.registeredAt||nowIso());
        run('INSERT INTO team_members(id,team_id,player_id,display_name,member_code,created_at) VALUES(?,?,?,?,?,?)',id('tm'),teamId,r.playerId,cleanText(r.nickname||r.fullName||'Capitán',50),r.playerCode||null,r.registeredAt||nowIso());
        for (const name of r.teammates || []) run('INSERT INTO team_members(id,team_id,player_id,display_name,member_code,created_at) VALUES(?,?,?,?,?,?)',id('tm'),teamId,null,cleanText(name,50),null,r.registeredAt||nowIso());
      }
      const regStatus = r.paymentStatus==='cancelled'?'cancelled':(r.queueStatus==='waitlist'?'waitlist':'confirmed');
      run(`INSERT INTO registrations(id,match_id,player_id,team_id,type,party_size,registration_status,payment_choice,payment_status,queue_position,reliability_snapshot,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,r.id||id('reg'),r.matchId,r.playerId,teamId,r.type||'individual',Number(r.partySize||1),regStatus,r.paymentChoice||'court',r.paymentStatus||'pending',regStatus==='waitlist'?1:null,100,r.registeredAt||nowIso(),r.updatedAt||r.registeredAt||nowIso());
    }
    for (const r of legacy.results || []) {
      const match = one('SELECT id FROM matches WHERE title=? AND date=? LIMIT 1',r.matchTitle||'',r.date||'');
      run(`INSERT INTO results(id,match_id,match_title,court,date,team_a,team_b,score_a,score_b,mvp_display,note,published,finalized_at,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,r.id||id('res'),match?.id||null,cleanText(r.matchTitle||'Pichanga',70),Number(r.court||1),r.date||'',cleanText(r.teamA||'Equipo A',60),cleanText(r.teamB||'Equipo B',60),Number(r.scoreA||0),Number(r.scoreB||0),cleanText(r.mvp||'',50),cleanText(r.note||'',180),r.published===false?0:1,r.createdAt||nowIso(),r.createdAt||nowIso(),r.updatedAt||r.createdAt||nowIso());
    }
  });
  metaSet('legacy_imported','1');
}

importLegacyIfNeeded();
ensureDefaultSeason();

module.exports = { db, DB_FILE, one, all, run, transaction, metaGet, metaSet, nowIso, id, bool, normalizePhone, cleanText, nextPlayerCode, ensureDefaultSeason };
