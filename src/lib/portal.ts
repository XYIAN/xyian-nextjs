import type { Metadata } from 'next';
import type { Intake } from '@/constants/portalIntake';
import type { Question } from '@/types';
import { pageMetadata } from './metadata';

/** The client portal exists only in builds that switch it on. Elsewhere its pages answer 404. */
export const PORTAL_ENABLED = process.env.NEXT_PUBLIC_PORTAL === 'on';

/** One answer: a choice's id or the typed text, and when it last changed, as an ISO time. */
export interface PortalAnswer {
    value: string;
    changed: string;
}

/** The answers of one client to one set of questions. Whose they are is the store's business. */
export interface PortalRecord {
    intake: string;
    /** By question id. A question with no answer is absent. */
    answers: Record<string, PortalAnswer>;
}

/** A portal page's metadata. It names the page, never a client or an answer, and keeps it out of search. */
export const portalMetadata = ({ title, path }: { title: string; path: string }): Metadata => ({
    ...pageMetadata({ title, description: 'The XYIAN client portal.', path }),
    robots: { index: false, follow: false },
});

/** An answer as it is kept: no space at the ends, one kind of line break, and one line where one is asked for. */
export const cleanAnswer = (question: Question, value: string): string => {
    const text = value.replace(/\r\n?/g, '\n').trim();
    if (question.kind !== 'text' || question.long) return text;
    // Line by line. One expression over the whole text takes time with the square of a long run of spaces.
    return text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .join(' ');
};

/** Why an answer cannot be kept, in words a client can read. No answer at all is fine. */
export const answerProblem = (question: Question, value: string): string | undefined => {
    if (!value) return undefined;
    if (question.kind === 'text') {
        return value.length > question.limit ? `That is longer than ${question.limit} characters.` : undefined;
    }
    return question.choices.some(({ id }) => id === value) ? undefined : 'That is not one of the answers.';
};

/** An answer in words: a choice by its label, typed text as typed. */
export const answerWords = (question: Question, value?: string): string | undefined => {
    if (!value) return undefined;
    return question.kind === 'text' ? value : question.choices.find(({ id }) => id === value)?.label;
};

const keptAnswer = (record: PortalRecord, question: string): PortalAnswer | undefined =>
    Object.hasOwn(record.answers, question) ? record.answers[question] : undefined;

/** What is kept for a question, if anything. */
export const keptValue = (record: PortalRecord, question: string): string | undefined =>
    keptAnswer(record, question)?.value;

/** How many of the questions have an answer. */
export const answeredCount = (intake: Intake, record: PortalRecord): number =>
    intake.questions.filter(({ id }) => keptAnswer(record, id)).length;

interface ExportedAnswer {
    id: string;
    question: string;
    kind: 'choice' | 'text';
    /** The answer in words, or null when there is none. */
    answer: string | null;
    /** The id of the choice, for a choice that is answered. */
    choice?: string;
    changed: string | null;
}

/** The file a client downloads, and later the file the people who build their site are given. */
export interface IntakeExport {
    format: 'xyian-intake';
    /** Goes up when the shape changes. */
    version: 1;
    intake: { id: string; title: string };
    exported: string;
    answers: ExportedAnswer[];
}

/** The questions and their answers, without the moment they were read: what a file and a mail both hold. */
export type IntakeAnswers = Pick<IntakeExport, 'intake' | 'answers'>;

/** Every question, in order, with its answer or none. It names no client. */
export const intakeAnswers = (intake: Intake, record: PortalRecord): IntakeAnswers => ({
    intake: { id: intake.id, title: intake.title },
    answers: intake.questions.map((question): ExportedAnswer => {
        const kept = keptAnswer(record, question.id);
        const answer = answerWords(question, kept?.value);
        const asked = { id: question.id, question: question.prompt };
        if (!kept || answer === undefined) {
            return { ...asked, kind: question.kind === 'text' ? 'text' : 'choice', answer: null, changed: null };
        }
        return question.kind === 'text'
            ? { ...asked, kind: 'text', answer, changed: kept.changed }
            : { ...asked, kind: 'choice', answer, choice: kept.value, changed: kept.changed };
    }),
});

/** The file's contents: the answers, and when they were read. */
export const intakeExport = (intake: Intake, record: PortalRecord, now: Date): IntakeExport => ({
    format: 'xyian-intake',
    version: 1,
    ...intakeAnswers(intake, record),
    exported: now.toISOString(),
});

export const intakeJson = (exported: IntakeExport): string => `${JSON.stringify(exported, null, 4)}\n`;

/**
 * The day of a moment, as year-month-day, where the reader is. A file made on the evening of the 30th
 * says the 30th, though it is the 31st in UTC. `zone` is for tests; left out, it is the device's own.
 */
const dayOf = (moment: string, zone?: string): string => {
    const time = new Date(moment);
    if (Number.isNaN(time.getTime())) return moment;
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(time);
    const part = (type: string) => parts.find((found) => found.type === type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
};

/**
 * The same answers for reading. Every line a client typed is quoted, so nothing typed can pass for a
 * heading or change how the rest is read. The JSON file keeps the exact time in UTC; this one names the day.
 */
export const intakeMarkdown = ({ intake, exported, answers }: IntakeExport, zone?: string): string => {
    const given = answers.filter(({ answer }) => answer !== null).length;
    const quoted = (text: string) =>
        text
            .split('\n')
            .map((line) => (line ? `> ${line}` : '>'))
            .join('\n');
    const sections = answers.map(({ question, kind, answer }) => {
        const body = answer === null ? '_No answer yet._' : kind === 'text' ? quoted(answer) : answer;
        return `## ${question}\n\n${body}\n`;
    });
    return [
        `# ${intake.title}\n`,
        `Exported ${dayOf(exported, zone)}. ${given} of ${answers.length} answered.\n`,
        ...sections,
    ].join('\n');
};

/**
 * The longest mail link the portal makes. Mail apps differ in how long a link they take, and the
 * shortest limits are near 2,000 characters.
 */
export const MAIL_LINK_LIMIT = 1900;

/**
 * A link that opens the client's own mail app with the answers in a new message. The site sends
 * nothing. The subject and the text are each encoded as one piece, so nothing a client typed can add a
 * recipient or a header. Past the limit the message carries no answer and asks for the file instead:
 * `whole` says which it is.
 */
export const intakeEmail = (
    { intake, answers }: IntakeAnswers,
    to: string,
    limit = MAIL_LINK_LIMIT
): { href: string; whole: boolean } => {
    const given = answers.filter(({ answer }) => answer !== null).length;
    const head = [intake.title, `${given} of ${answers.length} answered.`, ''];
    const link = (lines: string[]) => {
        const subject = encodeURIComponent(`My answers: ${intake.title}`);
        const body = encodeURIComponent(lines.join('\n').replace(/\r?\n/g, '\r\n'));
        return `mailto:${to}?subject=${subject}&body=${body}`;
    };
    const whole = link([...head, ...answers.flatMap(({ question, answer }) => [question, answer ?? 'No answer yet.', ''])]);
    return whole.length <= limit
        ? { href: whole, whole: true }
        : { href: link([...head, 'My answers are in the attached file.', '']), whole: false };
};
