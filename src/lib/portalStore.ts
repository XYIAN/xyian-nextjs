import type { Intake } from '@/constants/portalIntake';
import { answerProblem, cleanAnswer, type PortalAnswer, type PortalRecord } from './portal';

/**
 * Where a client's answers are kept. The portal pages talk to this and to nothing behind it, as the
 * checkout server talks to `PaymentsPort`.
 *
 * No call names a client: a page has no way to ask for someone else's answers. The store in the browser
 * holds one browser's answers; a store on a server reads the client from the session.
 */
export interface PortalStore {
    /** The answers of whoever is signed in. */
    load(): Promise<PortalRecord>;
    /** Keeps one answer and gives back the record as it now stands. An empty value removes the answer. */
    save(question: string, value: string): Promise<PortalRecord>;
    /** Removes every answer of whoever is signed in and gives back the record, now empty. */
    clear(): Promise<PortalRecord>;
}

/** Why a store would not keep an answer, in words a client can read. */
export class PortalStoreError extends Error {}

/** The three calls of the browser's storage that the stand-in needs. */
type Keep = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isAnswer = (kept: unknown): kept is PortalAnswer =>
    typeof kept === 'object' &&
    kept !== null &&
    typeof (kept as PortalAnswer).value === 'string' &&
    typeof (kept as PortalAnswer).changed === 'string';

/**
 * The stand-in store: answers in the browser's own storage, under one key named after the questions.
 * It needs no account, key or network. It checks what it is given and what it reads back, as a store on
 * a server must, because neither a page nor storage can be trusted to have done so.
 */
export const createBrowserStore = (intake: Intake, keep: Keep, now: () => Date = () => new Date()): PortalStore => {
    const key = `xyian-portal:${intake.id}`;

    const read = (): PortalRecord => {
        const answers: PortalRecord['answers'] = {};
        try {
            const kept = (JSON.parse(keep.getItem(key) ?? '{}') as { answers?: Record<string, unknown> }).answers ?? {};
            for (const question of intake.questions) {
                const answer = Object.hasOwn(kept, question.id) ? kept[question.id] : undefined;
                if (isAnswer(answer) && answer.value && !answerProblem(question, answer.value)) {
                    answers[question.id] = { value: answer.value, changed: answer.changed };
                }
            }
        } catch {
            // What cannot be read is as good as nothing kept.
        }
        return { intake: intake.id, answers };
    };

    return {
        load: async () => read(),
        save: async (id, value) => {
            const question = intake.questions.find((asked) => asked.id === id);
            if (!question) throw new PortalStoreError('That is not one of the questions.');
            const answer = cleanAnswer(question, value);
            const problem = answerProblem(question, answer);
            if (problem) throw new PortalStoreError(problem);

            const record = read();
            if (answer) record.answers[id] = { value: answer, changed: now().toISOString() };
            else delete record.answers[id];
            keep.setItem(key, JSON.stringify(record));
            return record;
        },
        clear: async () => {
            // Its own key and no other: the browser's storage is shared with the rest of the site.
            keep.removeItem(key);
            return read();
        },
    };
};
