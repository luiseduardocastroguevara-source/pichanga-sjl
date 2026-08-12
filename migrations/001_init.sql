CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK(id=1),
  business_name TEXT NOT NULL DEFAULT 'Pichanga SJL',
  subtitle TEXT NOT NULL DEFAULT 'Comunidad de fútbol',
  location TEXT NOT NULL DEFAULT 'San Juan de Lurigancho',
  whatsapp TEXT NOT NULL DEFAULT '',
  payment_number TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'Yape / Plin',
  payment_owner TEXT NOT NULL DEFAULT '',
  cancellation_hours INTEGER NOT NULL DEFAULT 4 CHECK(cancellation_hours BETWEEN 0 AND 168),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO settings(id) VALUES(1);

CREATE TABLE IF NOT EXISTS seasons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 0 CHECK(active IN (0,1)),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seasons_active ON seasons(active);

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  nickname TEXT NOT NULL,
  phone TEXT,
  preferred_position TEXT NOT NULL DEFAULT 'Polifuncional',
  uniform INTEGER NOT NULL DEFAULT 0 CHECK(uniform IN (0,1)),
  trusted INTEGER NOT NULL DEFAULT 0 CHECK(trusted IN (0,1)),
  public INTEGER NOT NULL DEFAULT 1 CHECK(public IN (0,1)),
  baseline_attendance INTEGER NOT NULL DEFAULT 0,
  baseline_goals INTEGER NOT NULL DEFAULT 0,
  baseline_assists INTEGER NOT NULL DEFAULT 0,
  baseline_rating REAL NOT NULL DEFAULT 0,
  baseline_rating_count INTEGER NOT NULL DEFAULT 0,
  baseline_no_shows INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_players_phone_unique ON players(phone) WHERE phone IS NOT NULL AND phone<>'';
CREATE INDEX IF NOT EXISTS idx_players_nickname ON players(nickname);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK(provider IN ('phone','google')),
  provider_id TEXT,
  email TEXT,
  phone TEXT,
  salt TEXT,
  iterations INTEGER,
  password_hash TEXT,
  reset_token_hash TEXT,
  reset_expires_at INTEGER,
  profile_complete INTEGER NOT NULL DEFAULT 1 CHECK(profile_complete IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_phone ON accounts(phone) WHERE phone IS NOT NULL AND phone<>'';
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_google ON accounts(provider,provider_id) WHERE provider_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_email ON accounts(email) WHERE email IS NOT NULL AND email<>'';

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  season_id TEXT NOT NULL REFERENCES seasons(id),
  title TEXT NOT NULL,
  court INTEGER NOT NULL CHECK(court BETWEEN 1 AND 9),
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  location TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0 CHECK(price>=0),
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 2 AND 60),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed','finalized','cancelled')),
  published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)),
  cancellation_hours INTEGER NOT NULL DEFAULT 4 CHECK(cancellation_hours BETWEEN 0 AND 168),
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(date,time);
CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status,published);

CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  captain_player_id TEXT NOT NULL REFERENCES players(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  player_id TEXT REFERENCES players(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  member_code TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_player ON team_members(player_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_members_unique_player ON team_members(team_id,player_id) WHERE player_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS registrations (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK(type IN ('individual','team')),
  party_size INTEGER NOT NULL DEFAULT 1 CHECK(party_size BETWEEN 1 AND 20),
  registration_status TEXT NOT NULL CHECK(registration_status IN ('confirmed','waitlist','cancelled','attended','no_show')),
  payment_choice TEXT NOT NULL CHECK(payment_choice IN ('advance','court')),
  payment_status TEXT NOT NULL CHECK(payment_status IN ('pending','paid','court','trusted','cancelled')),
  queue_position INTEGER,
  reliability_snapshot REAL NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  cancelled_at TEXT,
  cancellation_reason TEXT
);
CREATE INDEX IF NOT EXISTS idx_registrations_match ON registrations(match_id,registration_status);
CREATE INDEX IF NOT EXISTS idx_registrations_player ON registrations(player_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_registration_unique ON registrations(match_id,player_id) WHERE registration_status NOT IN ('cancelled');

CREATE TABLE IF NOT EXISTS results (
  id TEXT PRIMARY KEY,
  match_id TEXT UNIQUE REFERENCES matches(id) ON DELETE SET NULL,
  match_title TEXT NOT NULL,
  court INTEGER NOT NULL,
  date TEXT NOT NULL,
  team_a TEXT NOT NULL,
  team_b TEXT NOT NULL,
  score_a INTEGER NOT NULL CHECK(score_a BETWEEN 0 AND 99),
  score_b INTEGER NOT NULL CHECK(score_b BETWEEN 0 AND 99),
  mvp_player_id TEXT REFERENCES players(id) ON DELETE SET NULL,
  mvp_display TEXT,
  note TEXT,
  published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)),
  finalized_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_results_date ON results(date);

CREATE TABLE IF NOT EXISTS match_player_stats (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_name TEXT NOT NULL DEFAULT '',
  attended INTEGER NOT NULL DEFAULT 1 CHECK(attended IN (0,1)),
  goals INTEGER NOT NULL DEFAULT 0 CHECK(goals BETWEEN 0 AND 50),
  assists INTEGER NOT NULL DEFAULT 0 CHECK(assists BETWEEN 0 AND 50),
  rating REAL NOT NULL DEFAULT 0 CHECK(rating BETWEEN 0 AND 10),
  is_mvp INTEGER NOT NULL DEFAULT 0 CHECK(is_mvp IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(match_id,player_id)
);
CREATE INDEX IF NOT EXISTS idx_stats_player ON match_player_stats(player_id,match_id);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_player ON notifications(player_id,read_at,created_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_type TEXT NOT NULL,
  actor_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  detail TEXT,
  ip TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('admin','player')),
  subject_id TEXT NOT NULL,
  csrf TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
