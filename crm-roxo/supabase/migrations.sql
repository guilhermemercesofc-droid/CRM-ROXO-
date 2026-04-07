-- =========================================================
-- CRM ROXO — Supabase Migrations
-- Execute no SQL Editor do Supabase Dashboard
-- =========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================
-- WORKSPACES
-- =========================================================
CREATE TABLE IF NOT EXISTS workspaces (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  owner_id    UUID NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- USERS (profiles)
-- =========================================================
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role          TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('admin', 'agent')),
  full_name     TEXT,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- SECURITY DEFINER function to get current user's workspace_id
-- (avoids infinite recursion in RLS policies)
-- =========================================================
CREATE OR REPLACE FUNCTION get_my_workspace_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT workspace_id FROM users WHERE id = auth.uid() LIMIT 1;
$$;

-- =========================================================
-- RLS POLICIES — WORKSPACES
-- =========================================================
CREATE POLICY "workspace members can read their workspace"
  ON workspaces FOR SELECT
  USING (id = get_my_workspace_id());

CREATE POLICY "workspace owner can update"
  ON workspaces FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "anyone can insert workspace"
  ON workspaces FOR INSERT
  WITH CHECK (true);

-- =========================================================
-- RLS POLICIES — USERS
-- =========================================================
CREATE POLICY "users can read workspace members"
  ON users FOR SELECT
  USING (workspace_id = get_my_workspace_id());

CREATE POLICY "users can update their own profile"
  ON users FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "anyone can insert user profile"
  ON users FOR INSERT
  WITH CHECK (true);

-- =========================================================
-- CHANNELS
-- =========================================================
CREATE TABLE IF NOT EXISTS channels (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('whatsapp', 'instagram')),
  name          TEXT NOT NULL,
  credentials   JSONB NOT NULL DEFAULT '{}',
  status        TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'connecting')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can manage channels"
  ON channels FOR ALL
  USING (workspace_id = get_my_workspace_id());

-- =========================================================
-- PIPELINE STAGES
-- =========================================================
CREATE TABLE IF NOT EXISTS pipeline_stages (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  "order"       INTEGER NOT NULL,
  color         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE pipeline_stages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can manage pipeline stages"
  ON pipeline_stages FOR ALL
  USING (workspace_id = get_my_workspace_id());

-- =========================================================
-- CONTACTS
-- =========================================================
CREATE TABLE IF NOT EXISTS contacts (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id        UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  phone               TEXT,
  instagram_username  TEXT,
  channel_origin      TEXT CHECK (channel_origin IN ('whatsapp', 'instagram')),
  pipeline_stage_id   UUID REFERENCES pipeline_stages(id) ON DELETE SET NULL,
  external_id         TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS contacts_workspace_phone ON contacts(workspace_id, phone);
CREATE INDEX IF NOT EXISTS contacts_workspace_external ON contacts(workspace_id, external_id);

ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can manage contacts"
  ON contacts FOR ALL
  USING (workspace_id = get_my_workspace_id());

-- =========================================================
-- CONVERSATIONS
-- =========================================================
CREATE TABLE IF NOT EXISTS conversations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contact_id      UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  workspace_id    UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  channel_id      UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  assigned_to     UUID REFERENCES users(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS conversations_workspace_status ON conversations(workspace_id, status);
CREATE INDEX IF NOT EXISTS conversations_workspace_last_msg ON conversations(workspace_id, last_message_at DESC);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can manage conversations"
  ON conversations FOR ALL
  USING (workspace_id = get_my_workspace_id());

-- =========================================================
-- MESSAGES
-- =========================================================
CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'agent')),
  content         TEXT NOT NULL,
  media_url       TEXT,
  media_type      TEXT,
  external_id     TEXT UNIQUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS messages_conversation ON messages(conversation_id, created_at);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can manage messages"
  ON messages FOR ALL
  USING (
    conversation_id IN (
      SELECT id FROM conversations
      WHERE workspace_id = get_my_workspace_id()
    )
  );

-- =========================================================
-- NOTES
-- =========================================================
CREATE TABLE IF NOT EXISTS notes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contact_id    UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  author_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content       TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can manage notes"
  ON notes FOR ALL
  USING (workspace_id = get_my_workspace_id());

-- =========================================================
-- REALTIME
-- =========================================================
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
