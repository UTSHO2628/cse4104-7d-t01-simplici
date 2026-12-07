-- SimpliCI database schema (Week 06). Matches the ER diagram of Week 04 and database/schema.dbml.
-- PostgreSQL 14 or newer. All parent to child relations use ON DELETE CASCADE.

CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE lang AS ENUM ('bn', 'en');
CREATE TYPE reading_level AS ENUM ('beginner', 'university');
CREATE TYPE domain AS ENUM ('academic', 'medical', 'policy');
CREATE TYPE source_type AS ENUM ('pdf', 'image', 'text');
CREATE TYPE doc_status AS ENUM ('uploaded', 'processing', 'ready', 'failed');
CREATE TYPE extraction_method AS ENUM ('text', 'vision');
CREATE TYPE chat_role AS ENUM ('user', 'assistant');
CREATE TYPE verification_status AS ENUM ('verified', 'unverified', 'not_found');

CREATE TABLE users (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name               varchar(100) NOT NULL,
  email              varchar(255) NOT NULL,
  password_hash      varchar(100) NOT NULL,
  role               user_role NOT NULL DEFAULT 'user',
  preferred_language lang NOT NULL DEFAULT 'en',
  default_level      reading_level NOT NULL DEFAULT 'beginner',
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  last_login_at      timestamptz,
  CONSTRAINT users_name_not_blank CHECK (length(btrim(name)) >= 2)
);
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));

CREATE TABLE documents (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title             varchar(200) NOT NULL,
  source_type       source_type NOT NULL,
  domain            domain NOT NULL,
  original_filename varchar(255),
  storage_path      varchar(500),
  page_count        integer NOT NULL DEFAULT 0 CHECK (page_count >= 0),
  status            doc_status NOT NULL DEFAULT 'uploaded',
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX documents_user_created_idx ON documents (user_id, created_at DESC);

CREATE TABLE document_pages (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id       uuid NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  page_number       integer NOT NULL CHECK (page_number >= 1),
  text_content      text,
  extraction_method extraction_method NOT NULL DEFAULT 'text',
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT document_pages_unique_page UNIQUE (document_id, page_number)
);

CREATE TABLE simplifications (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id    uuid NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  language       lang NOT NULL,
  reading_level  reading_level NOT NULL,
  domain         domain NOT NULL,
  summary        text,
  explanation    text,
  glossary       jsonb,
  action_items   jsonb,
  alerts         jsonb,
  model_name     varchar(100),
  prompt_version varchar(50),
  input_tokens   integer CHECK (input_tokens >= 0),
  output_tokens  integer CHECK (output_tokens >= 0),
  response_ms    integer CHECK (response_ms >= 0),
  status         doc_status NOT NULL DEFAULT 'processing',
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX simplifications_cache_idx ON simplifications (document_id, language, reading_level, domain);

CREATE TABLE chat_messages (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id         uuid NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  user_id             uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role                chat_role NOT NULL,
  content             text NOT NULL,
  citations           jsonb,
  evidence_quote      text,
  verification_status verification_status,
  model_name          varchar(100),
  prompt_version      varchar(50),
  tokens_used         integer CHECK (tokens_used >= 0),
  response_ms         integer CHECK (response_ms >= 0),
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_messages_doc_created_idx ON chat_messages (document_id, created_at);

CREATE TABLE feedback (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  simplification_id uuid REFERENCES simplifications (id) ON DELETE CASCADE,
  chat_message_id   uuid REFERENCES chat_messages (id) ON DELETE CASCADE,
  rating            smallint NOT NULL,
  comment           text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feedback_rating_check CHECK (rating IN (1, -1)),
  CONSTRAINT feedback_one_target CHECK ((simplification_id IS NOT NULL) <> (chat_message_id IS NOT NULL))
);
CREATE UNIQUE INDEX feedback_user_simplification_unique ON feedback (user_id, simplification_id) WHERE simplification_id IS NOT NULL;
CREATE UNIQUE INDEX feedback_user_message_unique ON feedback (user_id, chat_message_id) WHERE chat_message_id IS NOT NULL;

CREATE TABLE share_links (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  simplification_id uuid NOT NULL REFERENCES simplifications (id) ON DELETE CASCADE,
  created_by        uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token             varchar(100) NOT NULL UNIQUE,
  expires_at        timestamptz NOT NULL,
  is_revoked        boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now()
);
