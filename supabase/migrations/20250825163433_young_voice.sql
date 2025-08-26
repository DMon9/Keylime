/*
# Enhanced Betting System Schema

1. New Tables
   - picks: User predictions/picks for games
   - bets: Peer-to-peer bets against picks
   - games: Sports games with scores and stats
   - contest_entries: User entries in contests

2. Security
   - Row Level Security enabled on all tables
   - Policies for authenticated users

3. Features
   - 1v1, 2v2, group contests
   - Over/under picks
   - Direct betting against picks
   - Historical and live game data
*/

-- Create games table for sports data
CREATE TABLE IF NOT EXISTS games (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sport text NOT NULL,
    league text NOT NULL,
    home_team text NOT NULL,
    away_team text NOT NULL,
    home_score integer DEFAULT 0,
    away_score integer DEFAULT 0,
    total_score integer GENERATED ALWAYS AS (home_score + away_score) STORED,
    game_time timestamptz NOT NULL,
    status text DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'final', 'postponed')),
    over_under_line numeric,
    spread_line numeric,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Create picks table for user predictions
CREATE TABLE IF NOT EXISTS picks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid DEFAULT auth.uid(),
    game_id uuid REFERENCES games(id) ON DELETE CASCADE,
    pick_type text NOT NULL CHECK (pick_type IN ('over', 'under', 'spread_home', 'spread_away', 'moneyline_home', 'moneyline_away')),
    pick_value numeric NOT NULL,
    stake_amount numeric NOT NULL CHECK (stake_amount > 0),
    odds numeric DEFAULT 1.0,
    status text DEFAULT 'open' CHECK (status IN ('open', 'matched', 'won', 'lost', 'push')),
    created_at timestamptz DEFAULT now(),
    expires_at timestamptz DEFAULT (now() + interval '24 hours')
);

-- Create bets table for peer-to-peer betting
CREATE TABLE IF NOT EXISTS bets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pick_id uuid REFERENCES picks(id) ON DELETE CASCADE,
    bettor_id uuid DEFAULT auth.uid(),
    bet_amount numeric NOT NULL CHECK (bet_amount > 0),
    status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'won', 'lost', 'push')),
    created_at timestamptz DEFAULT now()
);

-- Create contest_entries table
CREATE TABLE IF NOT EXISTS contest_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    contest_id uuid REFERENCES contests(id) ON DELETE CASCADE,
    user_id uuid DEFAULT auth.uid(),
    entry_fee numeric NOT NULL,
    picks jsonb DEFAULT '[]'::jsonb,
    total_score integer DEFAULT 0,
    rank integer,
    payout numeric DEFAULT 0,
    status text DEFAULT 'active' CHECK (status IN ('active', 'eliminated', 'winner')),
    created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE picks ENABLE ROW LEVEL SECURITY;
ALTER TABLE bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_entries ENABLE ROW LEVEL SECURITY;

-- Policies for games (public read)
CREATE POLICY "Anyone can read games"
    ON games
    FOR SELECT
    TO PUBLIC
    USING (true);

-- Policies for picks
CREATE POLICY "Users can read all open picks"
    ON picks
    FOR SELECT
    TO authenticated
    USING (status = 'open' OR user_id = auth.uid());

CREATE POLICY "Users can create their own picks"
    ON picks
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own picks"
    ON picks
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid());

-- Policies for bets
CREATE POLICY "Users can read bets they're involved in"
    ON bets
    FOR SELECT
    TO authenticated
    USING (bettor_id = auth.uid() OR EXISTS (
        SELECT 1 FROM picks WHERE picks.id = bets.pick_id AND picks.user_id = auth.uid()
    ));

CREATE POLICY "Users can create bets"
    ON bets
    FOR INSERT
    TO authenticated
    WITH CHECK (bettor_id = auth.uid());

-- Policies for contest entries
CREATE POLICY "Users can read contest entries"
    ON contest_entries
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can create their own entries"
    ON contest_entries
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- Create indexes
CREATE INDEX IF NOT EXISTS games_status_time_idx ON games(status, game_time);
CREATE INDEX IF NOT EXISTS games_league_idx ON games(league);
CREATE INDEX IF NOT EXISTS picks_status_idx ON picks(status);
CREATE INDEX IF NOT EXISTS picks_user_id_idx ON picks(user_id);
CREATE INDEX IF NOT EXISTS bets_pick_id_idx ON bets(pick_id);
CREATE INDEX IF NOT EXISTS contest_entries_contest_id_idx ON contest_entries(contest_id);

-- Insert sample games data
INSERT INTO games (sport, league, home_team, away_team, home_score, away_score, game_time, status, over_under_line, spread_line) VALUES
    ('football', 'NFL', 'Kansas City Chiefs', 'Buffalo Bills', 31, 24, now() - interval '2 hours', 'final', 47.5, -2.5),
    ('football', 'NFL', 'Dallas Cowboys', 'Philadelphia Eagles', 21, 26, now() - interval '1 day', 'final', 45.5, 3.5),
    ('football', 'NFL', 'Green Bay Packers', 'Chicago Bears', 0, 0, now() + interval '3 hours', 'scheduled', 42.5, -7.5),
    ('football', 'NFL', 'New England Patriots', 'New York Jets', 0, 0, now() + interval '1 day', 'scheduled', 38.5, -3.5),
    ('basketball', 'NBA', 'Los Angeles Lakers', 'Boston Celtics', 112, 108, now() - interval '3 hours', 'final', 220.5, -1.5),
    ('basketball', 'NBA', 'Golden State Warriors', 'Miami Heat', 0, 0, now() + interval '2 hours', 'scheduled', 215.5, -4.5),
    ('baseball', 'MLB', 'New York Yankees', 'Boston Red Sox', 8, 5, now() - interval '4 hours', 'final', 9.5, -1.5),
    ('baseball', 'MLB', 'Los Angeles Dodgers', 'San Francisco Giants', 0, 0, now() + interval '5 hours', 'scheduled', 8.5, -2.5)
ON CONFLICT DO NOTHING;

-- Update contests table for different contest types
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'contests' AND column_name = 'contest_type'
    ) THEN
        ALTER TABLE contests ADD COLUMN contest_type text DEFAULT 'standard' CHECK (contest_type IN ('standard', '1v1', '2v2', 'group', 'tournament'));
        ALTER TABLE contests ADD COLUMN max_entries integer DEFAULT 100;
        ALTER TABLE contests ADD COLUMN current_entries integer DEFAULT 0;
        ALTER TABLE contests ADD COLUMN prize_pool numeric DEFAULT 0;
    END IF;
END $$;

-- Insert sample contests
INSERT INTO contests (league, matchup, fee, contest_type, max_entries, start_time, end_time) VALUES
    ('NFL', 'Packers vs Bears - Pick the Winner', 25, '1v1', 2, now() + interval '2 hours', now() + interval '1 day'),
    ('NFL', 'Patriots vs Jets - Over/Under 38.5', 50, '2v2', 4, now() + interval '1 day', now() + interval '2 days'),
    ('NBA', 'Warriors vs Heat - Spread Pick', 100, 'group', 20, now() + interval '1 hour', now() + interval '8 hours'),
    ('MLB', 'Dodgers vs Giants - Total Runs', 15, 'tournament', 64, now() + interval '4 hours', now() + interval '2 days')
ON CONFLICT DO NOTHING;

-- Function to update contest entries count
CREATE OR REPLACE FUNCTION update_contest_entries_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE contests 
        SET current_entries = current_entries + 1,
            prize_pool = prize_pool + NEW.entry_fee,
            updated_at = now()
        WHERE id = NEW.contest_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE contests 
        SET current_entries = current_entries - 1,
            prize_pool = prize_pool - OLD.entry_fee,
            updated_at = now()
        WHERE id = OLD.contest_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for contest entries
DROP TRIGGER IF EXISTS update_contest_entries_trigger ON contest_entries;
CREATE TRIGGER update_contest_entries_trigger
    AFTER INSERT OR DELETE ON contest_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_contest_entries_count();