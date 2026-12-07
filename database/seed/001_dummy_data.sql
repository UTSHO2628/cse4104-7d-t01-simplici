-- Dummy data for development and testing only. Never use real personal or medical data.
-- Passwords:  admin@simplici.test = Admin@12345   |   rahim@simplici.test, nusrat@simplici.test = Password@123
-- The script can run more than once (ON CONFLICT DO NOTHING).

INSERT INTO users (id, name, email, password_hash, role, preferred_language, default_level) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Platform Admin', 'admin@simplici.test', '$2b$10$1QL/OEnw8pO9ha2.XSMlkeHWyolOOJkfiQuSUeICwdYkZq4jDXbkW', 'admin', 'en', 'university'),
  ('00000000-0000-4000-8000-000000000002', 'Rahim Uddin',    'rahim@simplici.test',  '$2b$10$s2YWPBNbnm/o1do/WQipPebWD4weYxly0z.9moqT66haE9prTqr5q', 'user',  'bn', 'beginner'),
  ('00000000-0000-4000-8000-000000000003', 'Nusrat Jahan',   'nusrat@simplici.test', '$2b$10$s2YWPBNbnm/o1do/WQipPebWD4weYxly0z.9moqT66haE9prTqr5q', 'user',  'bn', 'beginner')
ON CONFLICT DO NOTHING;

INSERT INTO documents (id, user_id, title, source_type, domain, page_count) VALUES
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000002', 'Scholarship notice (sample)', 'text', 'policy', 3),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-000000000003', 'Blood test report (sample)',  'text', 'medical', 2)
ON CONFLICT DO NOTHING;

INSERT INTO document_pages (id, document_id, page_number, text_content, extraction_method) VALUES
  ('00000000-0000-4000-8000-0000000001a1', '00000000-0000-4000-8000-0000000000a1', 1, 'Notice: Applications for the merit scholarship are open for final-year students.', 'text'),
  ('00000000-0000-4000-8000-0000000001a2', '00000000-0000-4000-8000-0000000000a1', 2, 'Applications must be submitted by 30 November 2026 to the department office.', 'text'),
  ('00000000-0000-4000-8000-0000000001a3', '00000000-0000-4000-8000-0000000000a1', 3, 'Required documents: a copy of the latest result sheet and a recommendation letter.', 'text'),
  ('00000000-0000-4000-8000-0000000001b1', '00000000-0000-4000-8000-0000000000a2', 1, 'Haemoglobin: 11.2 g/dL (reference range 12.0 to 15.5 g/dL).', 'text'),
  ('00000000-0000-4000-8000-0000000001b2', '00000000-0000-4000-8000-0000000000a2', 2, 'White blood cell count: 6,400 per microlitre (normal).', 'text')
ON CONFLICT DO NOTHING;
