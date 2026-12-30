import { IDEA_KINDS, IDEA_PARTS, type IdeaKind, type IdeaPart } from '@/constants/ideaParts';
import type { IdeaPiece } from '@/constants/ideaPieces';
import { IDEA_QUESTIONS, type IdeaQuestion } from '@/constants/ideaQuestions';
import { SITE } from '@/constants/site';
import type { ProjectModel } from '@/types';

/** /showcase exists only in builds that set this, so production stays without it until launch. */
export const SHOWCASE_ENABLED = process.env.NEXT_PUBLIC_SHOWCASE === 'on';

export interface ProjectMatch {
    project: ProjectModel;
    /** The chosen pieces this project shows. */
    shared: IdeaPiece[];
}

/** Projects that show at least one chosen piece, best match first. */
export const matchProjects = (
    projects: readonly ProjectModel[],
    pieces: readonly IdeaPiece[]
): ProjectMatch[] =>
    projects
        .map((project) => ({
            project,
            shared: pieces.filter(({ features }) =>
                features.some((feature) => project.features.includes(feature))
            ),
        }))
        .filter(({ shared }) => shared.length > 0)
        .sort((a, b) => b.shared.length - a.shared.length);

/** What the visitor answered: a question's id, then the id of the choice. */
export type IdeaAnswers = Readonly<Record<string, string>>;

export interface Mockup {
    /** Missing until the first question is answered. */
    kind?: IdeaKind;
    /** The parts that are inked. With none, the frame is a bare blueprint. */
    parts: IdeaPart[];
}

/** The mockup that the answers so far add up to. An answer that is not on the lists changes nothing. */
export const buildMockup = (answers: IdeaAnswers): Mockup => {
    const kind = IDEA_KINDS.find(({ id }) => id === answers.kind);
    return { kind, parts: IDEA_PARTS.filter(({ id }) => id === kind?.main) };
};

const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}.`;

/** What the mockup shows, in words, for visitors who cannot see the drawing. Empty for a bare blueprint. */
export const mockupStatus = ({ kind, parts }: Mockup): string =>
    kind ? [kind.name, ...parts.map(({ name }) => `${name} is inked in`)].map(sentence).join(' ') : '';

/** The answers that name a choice of their question, in the questions' order. */
const known = (
    answer: (question: string) => string | null | undefined,
    questions: readonly IdeaQuestion[]
): [string, string][] =>
    questions.flatMap(({ id, choices }) => {
        const choice = choices.find((choice) => choice.id === answer(id));
        return choice ? [[id, choice.id]] : [];
    });

const PARAM = 'with';

/**
 * The address of an idea, such as "/showcase?kind=booking&with=bookings,payments". It holds names from
 * our own lists and nothing else, so nothing a visitor types can end up in it.
 */
export const ideaHref = (pieces: readonly IdeaPiece[], answers: IdeaAnswers = {}): string => {
    const params = known((id) => answers[id], IDEA_QUESTIONS).map(([id, choice]) => `${id}=${choice}`);
    if (pieces.length) params.push(`${PARAM}=${pieces.map(({ id }) => id).join(',')}`);
    return params.length ? `/showcase?${params.join('&')}` : '/showcase';
};

/** The answers an address names. Unknown questions and choices are ignored. */
export const answersFromParams = (
    params: Pick<URLSearchParams, 'get'>,
    questions: readonly IdeaQuestion[]
): IdeaAnswers => Object.fromEntries(known((id) => params.get(id), questions));

/** The pieces an address names, in its order. Unknown and repeated ones are ignored. */
export const piecesFromParams = (
    params: Pick<URLSearchParams, 'get'>,
    pieces: readonly IdeaPiece[]
): IdeaPiece[] =>
    [...new Set((params.get(PARAM) ?? '').split(','))].flatMap(
        (id) => pieces.find((piece) => piece.id === id) ?? []
    );

/** A mailto link that starts the conversation with what the visitor answered and picked. */
export const ideaEmail = (pieces: readonly IdeaPiece[], answers: IdeaAnswers = {}): string => {
    const idea = `Hi, I have an idea for ${buildMockup(answers).kind?.name ?? 'something'}`;
    const body = [
        pieces.length ? `${idea} with:` : `${idea}.`,
        ...pieces.map(({ label }) => `- ${label}`),
        '',
        'A bit more about it:',
        '',
    ].join('\r\n');
    return `mailto:${SITE.email}?subject=${encodeURIComponent('An idea to build')}&body=${encodeURIComponent(body)}`;
};

/** Up to `count` different pieces, chosen with `random` (0 to 1, like Math.random). */
export const pickPieces = (
    pieces: readonly IdeaPiece[],
    count: number,
    random: () => number = Math.random
): IdeaPiece[] => {
    const left = [...pieces];
    const picked: IdeaPiece[] = [];
    while (picked.length < count && left.length > 0) {
        picked.push(...left.splice(Math.floor(random() * left.length), 1));
    }
    return picked;
};

/** One choice for every question, chosen with `random` (0 to 1, like Math.random). */
export const pickAnswers = (
    questions: readonly IdeaQuestion[],
    random: () => number = Math.random
): IdeaAnswers =>
    Object.fromEntries(
        questions.map(({ id, choices }) => [id, choices[Math.floor(random() * choices.length)].id])
    );
