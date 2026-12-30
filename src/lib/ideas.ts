import {
    IDEA_KINDS,
    IDEA_PARTS,
    IDEA_STAGES,
    IDEA_TABS,
    type IdeaKind,
    type IdeaPart,
    type IdeaPartId,
    type IdeaSlot,
    type IdeaStage,
} from '@/constants/ideaParts';
import { IDEA_EXTRAS_PROMPT, type IdeaPiece } from '@/constants/ideaPieces';
import {
    IDEA_DEEPER_QUESTIONS,
    IDEA_QUESTIONS,
    type IdeaChoice,
    type IdeaQuestion,
} from '@/constants/ideaQuestions';
import { IDEA_NAME_LIMIT } from '@/constants/ideaTune';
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

/** Everything that can be asked: the four questions, then the deeper ones. */
const ASKED: readonly IdeaQuestion[] = [...IDEA_QUESTIONS, ...IDEA_DEEPER_QUESTIONS];

/** The answers that name a choice of their question, in the questions' order. */
const known = (
    answer: (question: string) => string | null | undefined,
    questions: readonly IdeaQuestion[]
): [IdeaQuestion, IdeaChoice][] =>
    questions.flatMap((question) => {
        const choice = question.choices.find((choice) => choice.id === answer(question.id));
        return choice ? [[question, choice]] : [];
    });

/** What is left of the answers once those that are not on the lists are dropped, in the questions' order. */
export const knownAnswers = (answers: IdeaAnswers): IdeaAnswers =>
    Object.fromEntries(known((id) => answers[id], ASKED).map(([{ id }, choice]) => [id, choice.id]));

/** A place in the frame, from the top down. */
export interface MockupPlace {
    slot: IdeaSlot;
    /** The part that belongs here. Missing until an answer names one. */
    part?: IdeaPart;
    /** Inked in. Until then the place is a blueprint: its part's shapes, or a plain outline. */
    inked: boolean;
}

export interface Mockup {
    /** Missing until the first question is answered. */
    kind?: IdeaKind;
    /** The answers the drawing follows, by the ids of their choices. */
    subject?: string;
    mood?: string;
    /** Tabs in the frame. None until the visitor says how many pages. */
    tabs: number;
    /** The frame, from the top down. The kind lays it out; each other answer inks its own part. */
    places: MockupPlace[];
    /** The parts that are inked, in the frame's order. With none, the frame is a bare blueprint. */
    parts: IdeaPart[];
    /** All four questions are answered. */
    finished: boolean;
}

const partById = (id: IdeaPartId) => IDEA_PARTS.find((part) => part.id === id)!;
const inkedParts = (places: readonly MockupPlace[]) =>
    places.flatMap(({ part, inked }) => (part && inked ? [part] : []));

/**
 * The mockup that the answers add up to. It depends on the answers alone, not on the order they came
 * in. An answer that is not on the lists changes nothing.
 */
export const buildMockup = (answers: IdeaAnswers): Mockup => {
    const given = knownAnswers(answers);
    const answered = ({ inkedBy: { question, choice } }: IdeaPart) =>
        choice ? given[question] === choice : Boolean(given[question]);
    const kind = IDEA_KINDS.find(({ id }) => id === given.kind);
    // Every kind opens on a first screen, so that place is known before the kind is.
    const planned: MockupPlace[] = kind
        ? kind.parts.map(partById).map((part) => ({ slot: part.slot, part, inked: answered(part) }))
        : [
              { slot: 'first', part: partById('first-screen'), inked: answered(partById('first-screen')) },
              { slot: 'main', inked: false },
          ];
    const detail = IDEA_PARTS.find((part) => part.slot === 'detail' && answered(part));
    const places: MockupPlace[] = [...planned, { slot: 'detail', part: detail, inked: Boolean(detail) }];
    return {
        kind,
        subject: given.subject,
        mood: given.mood,
        tabs: IDEA_TABS[given.pages] ?? 0,
        places,
        parts: inkedParts(places),
        finished: IDEA_QUESTIONS.every(({ id }) => Boolean(given[id])),
    };
};

/**
 * The mockup as the owner asked to see it: every part as a blueprint, or every part inked, also those
 * whose answers are still to come. A place that no answer has named a part for stays a blueprint.
 */
export const stageMockup = (mockup: Mockup, stage: IdeaStage = 'answered'): Mockup => {
    if (stage === 'answered') return mockup;
    const places = mockup.places.map((place) => ({ ...place, inked: stage === 'inked' && Boolean(place.part) }));
    return { ...mockup, places, parts: inkedParts(places), finished: stage === 'inked' && mockup.finished };
};

/** The stage an address asks for. Only the owner writes it there: it is no part of an idea or its link. */
export const stageFromParams = (params: Pick<URLSearchParams, 'get'>): IdeaStage | undefined =>
    IDEA_STAGES.find(({ id }) => id === params.get('stage'))?.id;

const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}.`;

/** How an answer is named before the parts it inks. A question that is not here is said by its parts alone. */
const NAMED: Record<string, (choice: IdeaChoice) => string | undefined> = {
    kind: ({ id }) => IDEA_KINDS.find((kind) => kind.id === id)?.name,
    subject: ({ label }) => label,
    mood: ({ label }) => `colour mood: ${label}`,
    pages: ({ label }) => label,
};

/**
 * What the answers changed in the mockup, in words, for visitors who cannot see the drawing. It says
 * only what differs from `before`, so with nothing before it says the whole idea. Empty when nothing changed.
 */
export const mockupStatus = (answers: IdeaAnswers, before: IdeaAnswers = {}): string => {
    const changed = known((id) => answers[id], ASKED).filter(([{ id }, choice]) => before[id] !== choice.id);
    const inkedBefore = buildMockup(before).parts;
    const inked = buildMockup(answers)
        .parts.filter((part) => !inkedBefore.includes(part))
        .map((part) => ({ by: part.inkedBy.question, said: `${part.name} is inked in` }));
    return [
        // Each new answer, then the parts it inked.
        ...changed.flatMap(([question, choice]) => [
            NAMED[question.id]?.(choice),
            ...inked.filter(({ by }) => by === question.id).map(({ said }) => said),
        ]),
        // A part whose answer was given earlier, and whose place the new answer has laid out.
        ...inked.filter(({ by }) => !changed.some(([{ id }]) => id === by)).map(({ said }) => said),
    ]
        .flatMap((text) => (text ? sentence(text) : []))
        .join(' ');
};

export interface IdeaLine {
    question: string;
    answer: string;
}

/** What the idea contains, as plain lines: each question that has an answer, with that answer. */
export const ideaSummary = (answers: IdeaAnswers, pieces: readonly IdeaPiece[]): IdeaLine[] => {
    const lines = (questions: readonly IdeaQuestion[]) =>
        known((id) => answers[id], questions).map(([{ prompt }, { label }]) => ({ question: prompt, answer: label }));
    return [
        ...lines(IDEA_QUESTIONS),
        ...(pieces.length
            ? [{ question: IDEA_EXTRAS_PROMPT, answer: pieces.map(({ label }) => label).join(', ') }]
            : []),
        ...lines(IDEA_DEEPER_QUESTIONS),
    ];
};

/**
 * The business name as the mockup shows it: what was typed, up to the limit, with no spaces at the
 * ends and no runs of them inside. It is text and stays text. Nothing here puts it anywhere: the page
 * holds it in memory, and neither `ideaHref` nor `ideaEmail` is given it.
 */
export const ideaName = (typed: string): string => typed.slice(0, IDEA_NAME_LIMIT).replace(/\s+/g, ' ').trim();

const PARAM = 'with';

/**
 * The address of an idea, such as "/showcase?kind=booking&mood=calm&with=bookings,payments". It holds
 * names from our own lists and nothing else, so nothing a visitor types can end up in it.
 */
export const ideaHref = (pieces: readonly IdeaPiece[], answers: IdeaAnswers = {}): string => {
    const params = Object.entries(knownAnswers(answers)).map(([id, choice]) => `${id}=${choice}`);
    if (pieces.length) params.push(`${PARAM}=${pieces.map(({ id }) => id).join(',')}`);
    return params.length ? `/showcase?${params.join('&')}` : '/showcase';
};

/** The answers an address names. Unknown questions and choices are ignored. */
export const answersFromParams = (
    params: Pick<URLSearchParams, 'get'>,
    questions: readonly IdeaQuestion[]
): IdeaAnswers =>
    Object.fromEntries(known((id) => params.get(id), questions).map(([{ id }, choice]) => [id, choice.id]));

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
