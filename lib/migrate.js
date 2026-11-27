try {
  const dotenv = require("dotenv");
  dotenv.config({ path: ".env.local" });
  dotenv.config();
} catch {}

const { Pool } = require("pg");
const {
  PERMISSIONS,
  DEPT_DEFAULT_GRANTS,
  STARTER_ROLE_TEMPLATES,
} = require("./permissions");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set in .env.local or .env");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  const client = await pool.connect();

  try {
    console.log("Running ERP migrations...\n");

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('ADMIN', 'EMPLOYEE');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id                TEXT PRIMARY KEY,
        name              TEXT NOT NULL,
        email             TEXT UNIQUE NOT NULL,
        password          TEXT NOT NULL,
        role              user_role NOT NULL DEFAULT 'EMPLOYEE',
        status            TEXT NOT NULL DEFAULT 'Active',
        first_login       BOOLEAN NOT NULL DEFAULT TRUE,
        profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
        is_logged_in      BOOLEAN NOT NULL DEFAULT FALSE,
        login_ip          TEXT,
        login_device      TEXT,
        last_login        TIMESTAMPTZ,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at        TIMESTAMPTZ DEFAULT NOW(),
        created_by        TEXT
      );
    `);

    await client.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS status            TEXT NOT NULL DEFAULT 'Active',
        ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS is_logged_in      BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS login_ip          TEXT,
        ADD COLUMN IF NOT EXISTS login_device      TEXT,
        ADD COLUMN IF NOT EXISTS perm_version      INTEGER NOT NULL DEFAULT 1,
        ADD COLUMN IF NOT EXISTS updated_at        TIMESTAMPTZ DEFAULT NOW();
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id         TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        ip         TEXT,
        user_agent TEXT,
        active     BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id      TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        accent_color TEXT NOT NULL DEFAULT 'orange',
        compact_mode BOOLEAN NOT NULL DEFAULT FALSE,
        daily_focus  TEXT,
        pinned_views TEXT[] DEFAULT '{}',
        updated_at   TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL DEFAULT '',
        is_secret  BOOLEAN NOT NULL DEFAULT FALSE,
        updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS sub_roles (
        id         TEXT PRIMARY KEY,
        department TEXT NOT NULL,
        name       TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(department, name)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS sub_sub_roles (
        id          TEXT PRIMARY KEY,
        sub_role_id TEXT NOT NULL REFERENCES sub_roles(id) ON DELETE CASCADE,
        name        TEXT NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(sub_role_id, name)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_details (
        id                  TEXT PRIMARY KEY,
        user_id             TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        full_name           TEXT NOT NULL,
        phone_number        TEXT NOT NULL,
        date_of_birth       DATE,
        gender              TEXT,
        address             TEXT,
        city                TEXT,
        state               TEXT,
        postal_code         TEXT,
        country             TEXT,
        employee_type       TEXT NOT NULL DEFAULT 'Full-Time',
        department          TEXT NOT NULL DEFAULT '',
        designation         TEXT NOT NULL DEFAULT '',
        check_in_time       TIME,
        check_out_time      TIME,
        bank_account_number TEXT,
        bank_name           TEXT,
        ifsc_code           TEXT,
        sub_role_id         TEXT REFERENCES sub_roles(id) ON DELETE SET NULL,
        sub_sub_role_id     TEXT REFERENCES sub_sub_roles(id) ON DELETE SET NULL,
        created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at          TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      ALTER TABLE user_details
        ADD COLUMN IF NOT EXISTS sub_role_id     TEXT REFERENCES sub_roles(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS sub_sub_role_id TEXT REFERENCES sub_sub_roles(id) ON DELETE SET NULL;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS session_logs (
        id                   TEXT PRIMARY KEY,
        user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date                 DATE NOT NULL,
        login_date           DATE,
        logout_date          DATE,
        session_number       INT NOT NULL DEFAULT 1,
        session_start_time   TIMESTAMPTZ NOT NULL,
        session_end_time     TIMESTAMPTZ,
        session_duration     INT NOT NULL DEFAULT 0,
        break_count          INT NOT NULL DEFAULT 0,
        total_break_duration INT NOT NULL DEFAULT 0,
        status               TEXT NOT NULL DEFAULT 'ongoing',
        overtime_early       INT NOT NULL DEFAULT 0,
        shift_hours          INT NOT NULL DEFAULT 0,
        overtime_late        INT NOT NULL DEFAULT 0,
        total_overtime       INT NOT NULL DEFAULT 0,
        undertime            INT NOT NULL DEFAULT 0,
        created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at           TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, date, session_number)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS breaks (
        id          TEXT PRIMARY KEY,
        session_id  TEXT NOT NULL REFERENCES session_logs(id) ON DELETE CASCADE,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        start_time  TIMESTAMPTZ NOT NULL,
        end_time    TIMESTAMPTZ,
        duration    INT NOT NULL DEFAULT 0,
        reason      TEXT NOT NULL DEFAULT 'Personal',
        notes       TEXT,
        status      TEXT NOT NULL DEFAULT 'active',
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_activity (
        id                  TEXT PRIMARY KEY,
        user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date                DATE NOT NULL,
        status              TEXT NOT NULL DEFAULT 'logged_out',
        session_start_time  TIMESTAMPTZ,
        session_duration    INT NOT NULL DEFAULT 0,
        login_count         INT NOT NULL DEFAULT 0,
        total_break_time    INT NOT NULL DEFAULT 0,
        last_logged_in      TIMESTAMPTZ,
        last_logged_out     TIMESTAMPTZ,
        last_break_start    TIMESTAMPTZ,
        last_break_end      TIMESTAMPTZ,
        total_shift_hours   INT NOT NULL DEFAULT 0,
        total_overtime      INT NOT NULL DEFAULT 0,
        total_undertime     INT NOT NULL DEFAULT 0,
        created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at          TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, date)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS leave_requests (
        id               TEXT PRIMARY KEY,
        user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        leave_type       TEXT NOT NULL DEFAULT 'Casual',
        start_date       DATE NOT NULL,
        end_date         DATE NOT NULL,
        total_days       INT NOT NULL DEFAULT 1,
        reason           TEXT NOT NULL,
        criticality      TEXT NOT NULL DEFAULT 'Normal',
        status           TEXT NOT NULL DEFAULT 'pending',
        reviewed_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
        rejection_reason TEXT,
        reviewed_at      TIMESTAMPTZ,
        created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at       TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS meetings (
        id           TEXT PRIMARY KEY,
        title        TEXT NOT NULL,
        description  TEXT,
        scheduled_at TIMESTAMPTZ NOT NULL,
        duration_min INT NOT NULL DEFAULT 60,
        platform     TEXT NOT NULL DEFAULT 'GMeet',
        meeting_link TEXT,
        status       TEXT NOT NULL DEFAULT 'pending',
        created_by   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        concluded_at TIMESTAMPTZ,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS meeting_attendees (
        id          TEXT PRIMARY KEY,
        meeting_id  TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        attended    BOOLEAN NOT NULL DEFAULT FALSE,
        added_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(meeting_id, user_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS meeting_remarks (
        id         TEXT PRIMARY KEY,
        meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        remark     TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS payslips (
        id               TEXT PRIMARY KEY,
        user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_by       TEXT NOT NULL REFERENCES users(id),
        pay_period_start DATE NOT NULL,
        pay_period_end   DATE NOT NULL,
        basic_pay        NUMERIC(12,2) NOT NULL DEFAULT 0,
        hra              NUMERIC(12,2) NOT NULL DEFAULT 0,
        travel_allowance NUMERIC(12,2) NOT NULL DEFAULT 0,
        other_additions  NUMERIC(12,2) NOT NULL DEFAULT 0,
        gross_pay        NUMERIC(12,2) NOT NULL DEFAULT 0,
        pf_deduction     NUMERIC(12,2) NOT NULL DEFAULT 0,
        tax_deduction    NUMERIC(12,2) NOT NULL DEFAULT 0,
        other_deductions NUMERIC(12,2) NOT NULL DEFAULT 0,
        total_deductions NUMERIC(12,2) NOT NULL DEFAULT 0,
        net_pay          NUMERIC(12,2) NOT NULL DEFAULT 0,
        payment_mode     TEXT NOT NULL DEFAULT 'Bank Transfer',
        payment_date     DATE,
        status           TEXT NOT NULL DEFAULT 'pending',
        notes            TEXT,
        received_at      TIMESTAMPTZ,
        created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at       TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id          TEXT PRIMARY KEY,
        created_by  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        topic       TEXT NOT NULL,
        description TEXT NOT NULL,
        status      TEXT NOT NULL DEFAULT 'pending',
        elevated_to TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS lead_statuses (
        id         TEXT PRIMARY KEY,
        label      TEXT NOT NULL,
        slug       TEXT UNIQUE NOT NULL,
        position   INT  NOT NULL DEFAULT 0,
        color      TEXT NOT NULL DEFAULT '#3b82f6',
        is_default BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      INSERT INTO lead_statuses (id, label, slug, position, color, is_default) VALUES
        ('ls-1', 'New Lead',     'new_lead',     1, '#3b82f6', TRUE),
        ('ls-2', 'Contacted',    'contacted',    2, '#8b5cf6', FALSE),
        ('ls-3', 'Qualified',    'qualified',    3, '#06b6d4', FALSE),
        ('ls-4', 'Proposal',     'proposal',     4, '#f59e0b', FALSE),
        ('ls-5', 'Negotiation',  'negotiation',  5, '#f97316', FALSE),
        ('ls-6', 'Won',          'won',          6, '#22c55e', FALSE),
        ('ls-7', 'Lost',         'lost',         7, '#ef4444', FALSE)
      ON CONFLICT (slug) DO NOTHING;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS clients (
        id          TEXT PRIMARY KEY,
        created_by  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name        TEXT NOT NULL,
        industry    TEXT,
        website     TEXT,
        phone       TEXT,
        email       TEXT,
        address     TEXT,
        notes       TEXT,
        tags        TEXT[] DEFAULT '{}',
        status      TEXT NOT NULL DEFAULT 'active',
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS client_contacts (
        id          TEXT PRIMARY KEY,
        client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        name        TEXT NOT NULL,
        role        TEXT,
        email       TEXT,
        phone       TEXT,
        is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id              TEXT PRIMARY KEY,
        name            TEXT NOT NULL,
        email           TEXT,
        phone           TEXT,
        company         TEXT,
        source          TEXT NOT NULL DEFAULT 'Manual',
        criticality     TEXT NOT NULL DEFAULT 'Normal',
        status_slug     TEXT NOT NULL DEFAULT 'new_lead' REFERENCES lead_statuses(slug) ON UPDATE CASCADE,
        assigned_to     TEXT REFERENCES users(id) ON DELETE SET NULL,
        client_id       TEXT REFERENCES clients(id) ON DELETE SET NULL,
        deal_value      NUMERIC(14,2) DEFAULT 0,
        notes           TEXT,
        is_duplicate    BOOLEAN NOT NULL DEFAULT FALSE,
        merged_into     TEXT REFERENCES leads(id) ON DELETE SET NULL,
        webhook_payload JSONB,
        created_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      ALTER TABLE leads
        ADD COLUMN IF NOT EXISTS client_id  TEXT REFERENCES clients(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS deal_value NUMERIC(14,2) DEFAULT 0;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS website_leads (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(255) NOT NULL,
        company     VARCHAR(255),
        email       VARCHAR(255) NOT NULL,
        phone       VARCHAR(50),
        requirement TEXT,
        people      INTEGER,
        budget      VARCHAR(100),
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS lead_activity (
        id         TEXT PRIMARY KEY,
        lead_id    TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        actor_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        payload    JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS webhook_tokens (
        id         TEXT PRIMARY KEY,
        token      TEXT UNIQUE NOT NULL,
        label      TEXT NOT NULL,
        created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        active     BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS lead_followups (
        id           TEXT PRIMARY KEY,
        lead_id      TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        created_by   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        due_at       TIMESTAMPTZ NOT NULL,
        note         TEXT,
        priority     TEXT NOT NULL DEFAULT 'Normal',
        status       TEXT NOT NULL DEFAULT 'pending',
        completed_at TIMESTAMPTZ,
        completed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS lead_interactions (
        id             TEXT PRIMARY KEY,
        lead_id        TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        actor_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type           TEXT NOT NULL DEFAULT 'call',
        notes          TEXT NOT NULL,
        interacted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at     TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS proposals (
        id              TEXT PRIMARY KEY,
        lead_id         TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        created_by      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        version         INT NOT NULL DEFAULT 1,
        status          TEXT NOT NULL DEFAULT 'draft',
        title           TEXT NOT NULL DEFAULT 'Proposal',
        validity_date   DATE,
        notes           TEXT,
        discount_pct    NUMERIC(5,2) NOT NULL DEFAULT 0,
        subtotal        NUMERIC(14,2) NOT NULL DEFAULT 0,
        total           NUMERIC(14,2) NOT NULL DEFAULT 0,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS proposal_items (
        id           TEXT PRIMARY KEY,
        proposal_id  TEXT NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
        description  TEXT NOT NULL,
        qty          NUMERIC(10,2) NOT NULL DEFAULT 1,
        unit_price   NUMERIC(14,2) NOT NULL DEFAULT 0,
        amount       NUMERIC(14,2) NOT NULL DEFAULT 0,
        sort_order   INT NOT NULL DEFAULT 0
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS lead_attachments (
        id           TEXT PRIMARY KEY,
        lead_id      TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        uploaded_by  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        filename     TEXT NOT NULL,
        stored_name  TEXT NOT NULL,
        mime_type    TEXT NOT NULL DEFAULT 'application/octet-stream',
        file_size    BIGINT NOT NULL DEFAULT 0,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS developer_profiles (
        user_id      TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        skills       TEXT[] DEFAULT '{}',
        rating       NUMERIC(3,1) NOT NULL DEFAULT 3.0,
        availability TEXT NOT NULL DEFAULT 'available',
        notes        TEXT,
        updated_at   TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id              TEXT PRIMARY KEY,
        lead_id         TEXT REFERENCES leads(id) ON DELETE SET NULL,
        client_id       TEXT REFERENCES clients(id) ON DELETE SET NULL,
        created_by      TEXT NOT NULL REFERENCES users(id),
        assigned_dev    TEXT REFERENCES users(id) ON DELETE SET NULL,
        name            TEXT NOT NULL,
        description     TEXT,
        status          TEXT NOT NULL DEFAULT 'active',
        priority        TEXT NOT NULL DEFAULT 'Normal',
        deadline        DATE,
        deal_value      NUMERIC(14,2) DEFAULT 0,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_activity (
        id          TEXT PRIMARY KEY,
        project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        actor_id    TEXT NOT NULL REFERENCES users(id),
        event_type  TEXT NOT NULL,
        payload     JSONB DEFAULT '{}',
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_tasks (
        id          TEXT PRIMARY KEY,
        project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        created_by  TEXT NOT NULL REFERENCES users(id),
        assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
        title       TEXT NOT NULL,
        description TEXT,
        status      TEXT NOT NULL DEFAULT 'todo',
        priority    TEXT NOT NULL DEFAULT 'Normal',
        due_date    DATE,
        sort_order  INT NOT NULL DEFAULT 0,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_subtasks (
        id          TEXT PRIMARY KEY,
        task_id     TEXT NOT NULL REFERENCES project_tasks(id) ON DELETE CASCADE,
        title       TEXT NOT NULL,
        done        BOOLEAN NOT NULL DEFAULT FALSE,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_timeline (
        id          TEXT PRIMARY KEY,
        project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        author_id   TEXT NOT NULL REFERENCES users(id),
        content     TEXT NOT NULL,
        entry_type  TEXT NOT NULL DEFAULT 'update',
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_time_logs (
        id          TEXT PRIMARY KEY,
        project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id     TEXT NOT NULL REFERENCES users(id),
        date        DATE NOT NULL,
        hours       NUMERIC(5,2) NOT NULL,
        description TEXT,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_bugs (
        id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        project_id      TEXT REFERENCES projects(id) ON DELETE CASCADE,
        reported_by     TEXT NOT NULL REFERENCES users(id),
        assigned_to     TEXT REFERENCES users(id) ON DELETE SET NULL,
        title           TEXT NOT NULL,
        description     TEXT,
        priority        TEXT NOT NULL DEFAULT 'Normal',
        status          TEXT NOT NULL DEFAULT 'open',
        attachment_urls TEXT[] DEFAULT '{}',
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        resolved_at     TIMESTAMPTZ
      );
    `);

    await client.query(`
      ALTER TABLE project_bugs
        ALTER COLUMN id SET DEFAULT gen_random_uuid()::text,
        ALTER COLUMN project_id DROP NOT NULL,
        ADD COLUMN IF NOT EXISTS attachment_urls TEXT[] DEFAULT '{}';
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_files (
        id           TEXT PRIMARY KEY,
        project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        uploaded_by  TEXT NOT NULL REFERENCES users(id),
        filename     TEXT NOT NULL,
        stored_name  TEXT NOT NULL,
        mime_type    TEXT NOT NULL DEFAULT 'application/octet-stream',
        file_size    BIGINT NOT NULL DEFAULT 0,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id             TEXT PRIMARY KEY,
        project_id     TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        created_by     TEXT NOT NULL REFERENCES users(id),
        invoice_number TEXT NOT NULL,
        status         TEXT NOT NULL DEFAULT 'draft',
        subtotal       NUMERIC(14,2) NOT NULL DEFAULT 0,
        tax_pct        NUMERIC(5,2) NOT NULL DEFAULT 0,
        discount_pct   NUMERIC(5,2) NOT NULL DEFAULT 0,
        total          NUMERIC(14,2) NOT NULL DEFAULT 0,
        due_date       DATE,
        notes          TEXT,
        created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at     TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id           TEXT PRIMARY KEY,
        invoice_id   TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
        description  TEXT NOT NULL,
        qty          NUMERIC(10,2) NOT NULL DEFAULT 1,
        unit_price   NUMERIC(14,2) NOT NULL DEFAULT 0,
        amount       NUMERIC(14,2) NOT NULL DEFAULT 0,
        sort_order   INT NOT NULL DEFAULT 0
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id           TEXT PRIMARY KEY,
        invoice_id   TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
        project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        amount       NUMERIC(14,2) NOT NULL,
        method       TEXT NOT NULL DEFAULT 'bank_transfer',
        reference    TEXT,
        paid_at      DATE NOT NULL,
        notes        TEXT,
        created_by   TEXT NOT NULL REFERENCES users(id),
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS project_expenses (
        id           TEXT PRIMARY KEY,
        project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        created_by   TEXT NOT NULL REFERENCES users(id),
        category     TEXT NOT NULL DEFAULT 'other',
        description  TEXT NOT NULL,
        amount       NUMERIC(14,2) NOT NULL,
        expense_date DATE NOT NULL,
        receipt_url  TEXT,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS auditlogs (
        id          TEXT PRIMARY KEY,
        action      TEXT NOT NULL,
        criticality TEXT NOT NULL DEFAULT 'Low',
        done_by     TEXT REFERENCES users(id) ON DELETE SET NULL,
        done_by_ip  TEXT,
        time        TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS tickets (
        id              TEXT PRIMARY KEY,
        subject         TEXT NOT NULL,
        description     TEXT NOT NULL,
        status          TEXT NOT NULL DEFAULT 'Open',
        criticality     TEXT NOT NULL DEFAULT 'Normal',
        created_by      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        referred_users  TEXT[] DEFAULT '{}',
        attachment_urls TEXT[] DEFAULT '{}',
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ticket_replies (
        id              TEXT PRIMARY KEY,
        ticket_id       TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
        sender_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        message         TEXT NOT NULL,
        attachment_urls TEXT[] DEFAULT '{}',
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS webmail_credentials (
        id          TEXT PRIMARY KEY,
        user_id     TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        email       TEXT NOT NULL,
        password    TEXT NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS webmail_contacts (
        id          TEXT PRIMARY KEY,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        email       TEXT NOT NULL,
        name        TEXT,
        last_used   TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, email)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_rooms (
        id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        name        TEXT NOT NULL,
        agenda      TEXT,
        status      TEXT NOT NULL DEFAULT 'active',
        is_default  BOOLEAN NOT NULL DEFAULT FALSE,
        created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_room_members (
        room_id   TEXT NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
        user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role      TEXT NOT NULL DEFAULT 'member',
        joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (room_id, user_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        room_id     TEXT NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
        sender_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content     TEXT,
        msg_type    TEXT NOT NULL DEFAULT 'text',
        file_url    TEXT,
        file_name   TEXT,
        reply_to_id TEXT REFERENCES chat_messages(id) ON DELETE SET NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      ALTER TABLE chat_messages
        ADD COLUMN IF NOT EXISTS reply_to_id TEXT REFERENCES chat_messages(id) ON DELETE SET NULL;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_room_reads (
        room_id      TEXT NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
        user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (room_id, user_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS call_sessions (
        id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        room_id      TEXT NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
        initiator_id TEXT NOT NULL REFERENCES users(id),
        status       TEXT NOT NULL DEFAULT 'ringing',
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ended_at     TIMESTAMPTZ
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS call_participants (
        call_id   UUID NOT NULL REFERENCES call_sessions(id) ON DELETE CASCADE,
        user_id   TEXT NOT NULL REFERENCES users(id),
        joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        left_at   TIMESTAMPTZ,
        PRIMARY KEY (call_id, user_id)
      );
    `);

    await client.query(`
      INSERT INTO chat_rooms (id, name, agenda, status, is_default)
      VALUES ('general', 'General', 'Company-wide announcements & discussions', 'active', TRUE)
      ON CONFLICT (id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO chat_room_members (room_id, user_id, role)
      SELECT 'general', id, CASE WHEN role = 'ADMIN' THEN 'admin' ELSE 'member' END
      FROM users
      ON CONFLICT DO NOTHING;
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_sessions_user      ON user_sessions(user_id, active);
      CREATE INDEX IF NOT EXISTS idx_session_logs_user_date  ON session_logs(user_id, date);
      CREATE INDEX IF NOT EXISTS idx_session_logs_status     ON session_logs(status);
      CREATE INDEX IF NOT EXISTS idx_breaks_session          ON breaks(session_id);
      CREATE INDEX IF NOT EXISTS idx_breaks_user             ON breaks(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_activity_user      ON user_activity(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_activity_date      ON user_activity(date);
      CREATE INDEX IF NOT EXISTS idx_leave_requests_user     ON leave_requests(user_id);
      CREATE INDEX IF NOT EXISTS idx_leave_requests_status   ON leave_requests(status);
      CREATE INDEX IF NOT EXISTS idx_meetings_status         ON meetings(status);
      CREATE INDEX IF NOT EXISTS idx_meeting_attendees       ON meeting_attendees(meeting_id);
      CREATE INDEX IF NOT EXISTS idx_payslips_user           ON payslips(user_id);
      CREATE INDEX IF NOT EXISTS idx_payslips_status         ON payslips(status);
      CREATE INDEX IF NOT EXISTS idx_notes_elevated_to       ON notes(elevated_to);
      CREATE INDEX IF NOT EXISTS idx_auditlogs_time          ON auditlogs(time);
      CREATE INDEX IF NOT EXISTS idx_auditlogs_action        ON auditlogs(action);
      CREATE INDEX IF NOT EXISTS idx_chat_messages_room      ON chat_messages(room_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_leads_status            ON leads(status_slug);
      CREATE INDEX IF NOT EXISTS idx_projects_dev            ON projects(assigned_dev);
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        key           TEXT PRIMARY KEY,
        module        TEXT NOT NULL,
        resource      TEXT NOT NULL,
        action        TEXT NOT NULL,
        scope_capable BOOLEAN NOT NULL DEFAULT TRUE,
        description   TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS role_templates (
        id          TEXT PRIMARY KEY,
        name        TEXT UNIQUE NOT NULL,
        description TEXT DEFAULT '',
        base_role   user_role NOT NULL DEFAULT 'EMPLOYEE',
        department  TEXT DEFAULT '',
        is_system   BOOLEAN NOT NULL DEFAULT FALSE,
        created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS role_template_permissions (
        id             TEXT PRIMARY KEY,
        template_id    TEXT NOT NULL REFERENCES role_templates(id) ON DELETE CASCADE,
        permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
        effect         TEXT NOT NULL CHECK (effect IN ('ALLOW', 'DENY')),
        scope          TEXT NOT NULL DEFAULT 'all',
        condition      JSONB NOT NULL DEFAULT '{}'::jsonb,
        UNIQUE (template_id, permission_key)
      );

      CREATE TABLE IF NOT EXISTS role_permission_defaults (
        id             TEXT PRIMARY KEY,
        role           user_role NOT NULL,
        department     TEXT NOT NULL DEFAULT '',
        permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
        scope          TEXT NOT NULL DEFAULT 'all',
        condition      JSONB NOT NULL DEFAULT '{}'::jsonb,
        UNIQUE (role, department, permission_key)
      );

      CREATE TABLE IF NOT EXISTS user_permission_overrides (
        id             TEXT PRIMARY KEY,
        user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
        effect         TEXT NOT NULL CHECK (effect IN ('ALLOW', 'DENY')),
        scope          TEXT NOT NULL DEFAULT 'all',
        condition      JSONB NOT NULL DEFAULT '{}'::jsonb,
        reason         TEXT,
        granted_by     TEXT REFERENCES users(id) ON DELETE SET NULL,
        expires_at     TIMESTAMPTZ,
        created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, permission_key)
      );

      CREATE TABLE IF NOT EXISTS abac_policies (
        id             TEXT PRIMARY KEY,
        name           TEXT NOT NULL,
        priority       INTEGER NOT NULL DEFAULT 100,
        effect         TEXT NOT NULL CHECK (effect IN ('ALLOW', 'DENY')),
        resource       TEXT NOT NULL,
        action         TEXT NOT NULL,
        subject_match  JSONB NOT NULL DEFAULT '{}'::jsonb,
        resource_match JSONB NOT NULL DEFAULT '{}'::jsonb,
        env_match      JSONB NOT NULL DEFAULT '{}'::jsonb,
        enabled        BOOLEAN NOT NULL DEFAULT TRUE,
        created_by     TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE user_details
        ADD COLUMN IF NOT EXISTS role_template_id TEXT REFERENCES role_templates(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS abac_attributes  JSONB NOT NULL DEFAULT '{}'::jsonb;

      CREATE INDEX IF NOT EXISTS idx_user_perm_overrides_user ON user_permission_overrides(user_id);
      CREATE INDEX IF NOT EXISTS idx_role_tpl_perms_tpl       ON role_template_permissions(template_id);
      CREATE INDEX IF NOT EXISTS idx_abac_policies_enabled    ON abac_policies(enabled, priority);
    `);

    for (const p of PERMISSIONS) {
      await client.query(
        `INSERT INTO permissions (key, module, resource, action, scope_capable, description)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (key) DO UPDATE SET
           module = EXCLUDED.module,
           resource = EXCLUDED.resource,
           action = EXCLUDED.action,
           scope_capable = EXCLUDED.scope_capable,
           description = EXCLUDED.description`,
        [p.key, p.module, p.resource, p.action, p.scopeCapable, p.description]
      );
    }

    for (const [dept, grants] of Object.entries(DEPT_DEFAULT_GRANTS)) {
      for (const g of grants) {
        const defId = `rpd-emp-${dept || "general"}-${g.key.replace(/[^a-z0-9]/gi, "-")}`;
        await client.query(
          `INSERT INTO role_permission_defaults (id, role, department, permission_key, scope)
           VALUES ($1, 'EMPLOYEE', $2, $3, $4)
           ON CONFLICT (role, department, permission_key) DO NOTHING`,
          [defId, dept, g.key, g.scope || "all"]
        );
      }
    }

    for (const tpl of STARTER_ROLE_TEMPLATES) {
      await client.query(
        `INSERT INTO role_templates (id, name, description, base_role, department, is_system)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (name) DO NOTHING`,
        [tpl.id, tpl.name, tpl.description, tpl.base_role, tpl.department, tpl.is_system]
      );

      const { rows: tplRows } = await client.query(
        `SELECT id FROM role_templates WHERE name = $1 LIMIT 1`,
        [tpl.name]
      );
      const targetTplId = tplRows[0]?.id;
      if (targetTplId) {
        for (const g of tpl.grants) {
          const rtpId = `${targetTplId}-${g.key.replace(/[^a-z0-9]/gi, "-")}`;
          await client.query(
            `INSERT INTO role_template_permissions (id, template_id, permission_key, effect, scope)
             VALUES ($1, $2, $3, 'ALLOW', $4)
             ON CONFLICT (template_id, permission_key) DO NOTHING`,
            [rtpId, targetTplId, g.key, g.scope || "all"]
          );
        }
      }
    }

    console.log("All migrations complete.");
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((e) => {
  console.error("Migration failed:", e.message);
  process.exit(1);
});
