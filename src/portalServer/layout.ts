import 'server-only';
/**
 * The portal's tables: the one description of them, as SQL. Every statement can be run again without
 * harm, so "set up" and "update" are the same act. Once a database has been set up from it, every change
 * here raises LAYOUT_VERSION. Until then there is nothing to tell apart, and it stays at 1.
 *
 * Messages get their table in the slice that sends them.
 */
export const LAYOUT_VERSION = 1;

/** A project's states, in the order a project goes through them. */
export const PROJECT_STATES = ['intake', 'design', 'build', 'review', 'live', 'paused'] as const;

/** The most characters of a name, a title, a note and an answer. The tables hold the same numbers. */
export const LIMITS = { name: 80, title: 120, note: 2000, answer: 4000, question: 80 } as const;

const states = PROJECT_STATES.map((state) => `'${state}'`).join(', ');

export const LAYOUT: readonly string[] = [
    // One row: the version of this layout.
    `CREATE TABLE IF NOT EXISTS portal_meta (
        one boolean PRIMARY KEY DEFAULT true CHECK (one),
        version integer NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS portal_company (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND ${LIMITS.name}),
        seats integer NOT NULL CHECK (seats BETWEEN 1 AND 50),
        made_at timestamptz NOT NULL,
        off_at timestamptz
    )`,
    // No address and no phone number: the portal mails nobody, so it keeps none.
    `CREATE TABLE IF NOT EXISTS portal_person (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        company uuid NOT NULL REFERENCES portal_company (id) ON DELETE CASCADE,
        name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND ${LIMITS.name}),
        admin boolean NOT NULL DEFAULT false,
        invited_at timestamptz NOT NULL,
        joined_at timestamptz,
        seen_at timestamptz,
        removed_at timestamptz
    )`,
    `CREATE INDEX IF NOT EXISTS portal_person_company ON portal_person (company)`,
    // Never the code: its hash. made_by is empty when the owner made it.
    `CREATE TABLE IF NOT EXISTS portal_code (
        hash text PRIMARY KEY CHECK (hash ~ '^[0-9a-f]{64}$'),
        person uuid NOT NULL REFERENCES portal_person (id) ON DELETE CASCADE,
        made_by uuid REFERENCES portal_person (id) ON DELETE CASCADE,
        made_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        void_at timestamptz
    )`,
    `CREATE INDEX IF NOT EXISTS portal_code_person ON portal_code (person)`,
    `CREATE INDEX IF NOT EXISTS portal_code_made_by ON portal_code (made_by)`,
    // An owner's session names no person, and a person's names one and the code it came from. A row
    // that breaks this cannot be stored, so a missing person can never read as the owner.
    `CREATE TABLE IF NOT EXISTS portal_session (
        hash text PRIMARY KEY CHECK (hash ~ '^[0-9a-f]{64}$'),
        role text NOT NULL,
        person uuid REFERENCES portal_person (id) ON DELETE CASCADE,
        code text REFERENCES portal_code (hash) ON DELETE CASCADE,
        made_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        CHECK (
            (role = 'owner' AND person IS NULL AND code IS NULL)
            OR (role = 'person' AND person IS NOT NULL AND code IS NOT NULL)
        )
    )`,
    `CREATE INDEX IF NOT EXISTS portal_session_person ON portal_session (person)`,
    `CREATE INDEX IF NOT EXISTS portal_session_code ON portal_session (code)`,
    `CREATE TABLE IF NOT EXISTS portal_project (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        company uuid NOT NULL REFERENCES portal_company (id) ON DELETE CASCADE,
        name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND ${LIMITS.title}),
        state text NOT NULL DEFAULT 'intake' CHECK (state IN (${states})),
        note text NOT NULL DEFAULT '' CHECK (char_length(note) <= ${LIMITS.note}),
        made_at timestamptz NOT NULL,
        changed_at timestamptz NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS portal_project_company ON portal_project (company)`,
    // A draft until sent_at is set.
    `CREATE TABLE IF NOT EXISTS portal_form (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project uuid NOT NULL REFERENCES portal_project (id) ON DELETE CASCADE,
        title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND ${LIMITS.title}),
        questions jsonb NOT NULL CHECK (jsonb_typeof(questions) = 'array' AND char_length(questions::text) <= 60000),
        made_at timestamptz NOT NULL,
        sent_at timestamptz
    )`,
    `CREATE INDEX IF NOT EXISTS portal_form_project ON portal_form (project)`,
    // Rows are added, never changed: the newest version of a question is its answer, the older ones
    // its history. Two rows cannot have the same version, so two changes at once cannot both win.
    `CREATE TABLE IF NOT EXISTS portal_answer (
        form uuid NOT NULL REFERENCES portal_form (id) ON DELETE CASCADE,
        question text NOT NULL CHECK (char_length(question) BETWEEN 1 AND ${LIMITS.question}),
        version integer NOT NULL CHECK (version >= 1),
        value text NOT NULL CHECK (char_length(value) <= ${LIMITS.answer}),
        given_at timestamptz NOT NULL,
        role text NOT NULL,
        person uuid REFERENCES portal_person (id) ON DELETE CASCADE,
        PRIMARY KEY (form, question, version),
        CHECK ((role = 'owner' AND person IS NULL) OR (role = 'person' AND person IS NOT NULL))
    )`,
    `CREATE INDEX IF NOT EXISTS portal_answer_person ON portal_answer (person)`,
    `INSERT INTO portal_meta (version) VALUES (${LAYOUT_VERSION})
        ON CONFLICT (one) DO UPDATE SET version = GREATEST(portal_meta.version, EXCLUDED.version)`,
];
