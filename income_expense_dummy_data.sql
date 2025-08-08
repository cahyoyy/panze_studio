-- =================================================================
-- INCOME AND EXPENSE TABLES WITH DUMMY DATA (USD FORMAT)
-- =================================================================

-- Create income table
CREATE TABLE IF NOT EXISTS income (
  id SERIAL PRIMARY KEY,
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  category income_category DEFAULT 'OTHER',
  project_id INTEGER REFERENCES projects(id),
  received_at TIMESTAMPTZ NOT NULL,
  received_by UUID NOT NULL REFERENCES users(id),
  payment_method payment_method DEFAULT 'BANK_TRANSFER',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create expense table
CREATE TABLE IF NOT EXISTS expense (
  id SERIAL PRIMARY KEY,
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  category expense_category DEFAULT 'OTHER',
  project_id INTEGER REFERENCES projects(id),
  spent_at TIMESTAMPTZ NOT NULL,
  spent_by UUID NOT NULL REFERENCES users(id),
  payment_method payment_method DEFAULT 'BANK_TRANSFER',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert dummy income data (USD format)
INSERT INTO income (description, amount, category, project_id, received_at, received_by, payment_method, notes) VALUES
('Project Alpha Payment', 5000.00, 'PROJECT', 7, '2024-01-15 10:30:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'BANK_TRANSFER', 'Final payment for Project Alpha'),
('Web Development Service', 3500.00, 'SERVICE', 8, '2024-02-20 14:15:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'PAYPAL', 'Monthly retainer for web development'),
('Mobile App Development', 7500.00, 'PROJECT', 7, '2024-03-10 09:45:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'BANK_TRANSFER', 'Phase 1 payment for mobile app'),
('Consulting Services', 2800.00, 'SERVICE', 8, '2024-04-05 16:20:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'CREDIT_CARD', 'IT consulting for Q2'),
('E-commerce Platform', 12000.00, 'PROJECT', 7, '2024-05-12 11:00:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'BANK_TRANSFER', 'Full payment for e-commerce project'),
('UI/UX Design Package', 4200.00, 'SERVICE', 8, '2024-06-18 13:30:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'PAYPAL', 'Design services for startup');

-- Insert dummy expense data (USD format)
INSERT INTO expense (description, amount, category, project_id, spent_at, spent_by, payment_method, notes) VALUES
('Laptop for Development', 1800.00, 'EQUIPMENT', 7, '2024-01-08 10:00:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'CREDIT_CARD', 'MacBook Pro for development team'),
('Adobe Creative Suite', 600.00, 'SOFTWARE', 8, '2024-02-01 14:30:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'CREDIT_CARD', 'Annual subscription for design tools'),
('Business Travel - Conference', 1200.00, 'TRAVEL', 7, '2024-03-15 08:45:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'CREDIT_CARD', 'Tech conference in San Francisco'),
('Office Supplies', 350.00, 'OFFICE', 8, '2024-04-10 12:15:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'CASH', 'Monthly office supplies'),
('Team Lunch Meeting', 200.00, 'OFFICE', 7, '2024-05-20 18:00:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'CASH', 'Team building lunch'),
('Marketing Campaign', 2500.00, 'MARKETING', 8, '2024-06-25 15:30:00', '6978aff7-6bee-466e-beb8-1d859f827978', 'BANK_TRANSFER', 'Digital marketing campaign for Q2');

-- Enable Row Level Security
ALTER TABLE income ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense ENABLE ROW LEVEL SECURITY;

-- Create policies for income table
CREATE POLICY "Users can view their own income" 
  ON income 
  FOR SELECT 
  USING (auth.uid() = received_by);

CREATE POLICY "Users can insert their own income" 
  ON income 
  FOR INSERT 
  WITH CHECK (auth.uid() = received_by);

CREATE POLICY "Users can update their own income" 
  ON income 
  FOR UPDATE 
  USING (auth.uid() = received_by);

CREATE POLICY "Users can delete their own income" 
  ON income 
  FOR DELETE 
  USING (auth.uid() = received_by);

-- Create policies for expense table
CREATE POLICY "Users can view their own expenses" 
  ON expense 
  FOR SELECT 
  USING (auth.uid() = spent_by);

CREATE POLICY "Users can insert their own expenses" 
  ON expense 
  FOR INSERT 
  WITH CHECK (auth.uid() = spent_by);

CREATE POLICY "Users can update their own expenses" 
  ON expense 
  FOR UPDATE 
  USING (auth.uid() = spent_by);

CREATE POLICY "Users can delete their own expenses" 
  ON expense 
  FOR DELETE 
  USING (auth.uid() = spent_by);

-- Grant permissions
GRANT ALL ON income TO authenticated;
GRANT ALL ON expense TO authenticated;
GRANT ALL ON income TO service_role;
GRANT ALL ON expense TO service_role; 