/*
# Contest Platform Database Schema

1. Tables
   - contests: Main contest data with league, matchup, and fee information
   - transactions: Payment transaction records
   - participants: Contest participation tracking

2. Security
   - Row Level Security enabled on all tables
   - Policies for authenticated users

3. Sample Data
   - Initial contest data for NFL and NCAA leagues
*/

-- Create contests table
CREATE TABLE IF NOT EXISTS contests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    league text NOT NULL,
    matchup text NOT NULL,
    fee numeric NOT NULL CHECK (fee > 0),
    max_participants integer DEFAULT 100,
    current_participants integer DEFAULT 0,
    status text DEFAULT 'active' CHECK (status IN ('active', 'closed', 'completed')),
    start_time timestamptz,
    end_time timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    contest_id uuid REFERENCES contests(id) ON DELETE CASCADE,
    transaction_id text UNIQUE NOT NULL,
    amount numeric NOT NULL,
    fee numeric NOT NULL,
    payout numeric NOT NULL,
    status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_method text DEFAULT 'card',
    user_email text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Create participants table
CREATE TABLE IF NOT EXISTS participants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    contest_id uuid REFERENCES contests(id) ON DELETE CASCADE,
    transaction_id uuid REFERENCES transactions(id) ON DELETE CASCADE,
    user_email text NOT NULL,
    entry_time timestamptz DEFAULT now(),
    status text DEFAULT 'active' CHECK (status IN ('active', 'withdrawn', 'disqualified'))
);

-- Enable Row Level Security
ALTER TABLE contests ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;

-- Create policies for contests (public read access)
CREATE POLICY "Anyone can read active contests"
    ON contests
    FOR SELECT
    TO PUBLIC
    USING (status = 'active');

-- Create policies for transactions (users can only see their own)
CREATE POLICY "Users can read own transactions"
    ON transactions
    FOR SELECT
    TO authenticated
    USING (user_email = auth.email());

CREATE POLICY "System can insert transactions"
    ON transactions
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Create policies for participants
CREATE POLICY "Users can read own participation"
    ON participants
    FOR SELECT
    TO authenticated
    USING (user_email = auth.email());

CREATE POLICY "System can insert participants"
    ON participants
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS contests_status_idx ON contests(status);
CREATE INDEX IF NOT EXISTS contests_league_idx ON contests(league);
CREATE INDEX IF NOT EXISTS transactions_contest_id_idx ON transactions(contest_id);
CREATE INDEX IF NOT EXISTS transactions_status_idx ON transactions(status);
CREATE INDEX IF NOT EXISTS participants_contest_id_idx ON participants(contest_id);
CREATE INDEX IF NOT EXISTS participants_user_email_idx ON participants(user_email);

-- Insert sample contest data
INSERT INTO contests (league, matchup, fee, max_participants, start_time, end_time) VALUES
    ('NFL', 'Patriots vs Jets', 50, 100, now() + interval '1 hour', now() + interval '1 day'),
    ('NCAA', 'Duke vs UNC', 25, 200, now() + interval '2 hours', now() + interval '2 days'),
    ('NBA', 'Lakers vs Celtics', 75, 50, now() + interval '3 hours', now() + interval '1 day'),
    ('MLB', 'Yankees vs Red Sox', 30, 150, now() + interval '4 hours', now() + interval '2 days')
ON CONFLICT DO NOTHING;

-- Create function to update participant count
CREATE OR REPLACE FUNCTION update_contest_participants()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE contests 
        SET current_participants = current_participants + 1,
            updated_at = now()
        WHERE id = NEW.contest_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE contests 
        SET current_participants = current_participants - 1,
            updated_at = now()
        WHERE id = OLD.contest_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update participant counts
DROP TRIGGER IF EXISTS update_participant_count ON participants;
CREATE TRIGGER update_participant_count
    AFTER INSERT OR DELETE ON participants
    FOR EACH ROW
    EXECUTE FUNCTION update_contest_participants();