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
import { IDEA_EXTRAS, type IdeaExtra } from '@/constants/ideaExtras';
import { IDEA_EXTRAS_PROMPT, type IdeaPiece } from '@/constants/ideaPieces';
import {
    IDEA_DEEPER_QUESTIONS,
    IDEA_QUESTIONS,
    type IdeaChoice,
    type IdeaQuestion,
} from '@/constants/ideaQuestions';
import { IDEA_NAME_LIMIT, IDEA_TUNE_WORDS } from '@/constants/ideaTune';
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

/** One of the four extras, drawn under the parts. Inked, unless the owner asked to see blueprints. */
export interface MockupExtra {
    extra: IdeaExtra;
    inked: boolean;
}

/**
 * What a visitor changed by hand that reshapes the mockup: the sections switched off, by the ids of
 * their parts, and the picked pieces, four of which add an extra.
 */
export interface IdeaTune {
    off?: readonly string[];
    pieces?: readonly IdeaPiece[];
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
    /** The extras that are switched on, in their own order. They come after every part and replace none. */
    extras: MockupExtra[];
    /** All four questions are answered. */
    finished: boolean;
}

const partById = (id: IdeaPartId) => IDEA_PARTS.find((part) => part.id === id)!;
const inkedParts = (places: readonly MockupPlace[]) =>
    places.flatMap(({ part, inked }) => (part && inked ? [part] : []));

/** A part that can be switched off: any but a kind's main part, which holds its task. */
const isSection = ({ slot }: IdeaPart) => slot !== 'main';

/**
 * The sections on a list that can be switched off, in the frame's order. A main part, a name that is
 * not on our list and a repeat are dropped, so nothing else can reach an address.
 */
export const knownOff = (off: readonly string[]): IdeaPartId[] =>
    IDEA_PARTS.filter((part) => isSection(part) && off.includes(part.id)).map(({ id }) => id);

/** The list of switched-off sections after one more press on a section's switch. */
export const toggleOff = (off: readonly string[], id: string): IdeaPartId[] =>
    knownOff(off.includes(id) ? off.filter((other) => other !== id) : [...off, id]);

/**
 * The mockup that the answers add up to. It depends on the answers alone, not on the order they came
 * in. An answer that is not on the lists changes nothing.
 *
 * `tune` is what was changed by hand. A section that is switched off is left out; a kind's main part
 * never is. Each picked piece that has an extra adds it under the parts, and takes nothing away.
 */
export const buildMockup = (answers: IdeaAnswers, { off = [], pieces = [] }: IdeaTune = {}): Mockup => {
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
    const hidden = knownOff(off);
    const places: MockupPlace[] = [...planned, { slot: 'detail' as const, part: detail, inked: Boolean(detail) }].filter(
        ({ part }) => !part || !hidden.includes(part.id)
    );
    return {
        kind,
        subject: given.subject,
        mood: given.mood,
        tabs: IDEA_TABS[given.pages] ?? 0,
        places,
        parts: inkedParts(places),
        extras: IDEA_EXTRAS.filter(({ piece }) => pieces.some(({ id }) => id === piece)).map((extra) => ({
            extra,
            inked: true,
        })),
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
    const extras = mockup.extras.map(({ extra }) => ({ extra, inked: stage === 'inked' }));
    return { ...mockup, places, parts: inkedParts(places), extras, finished: stage === 'inked' && mockup.finished };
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

/** A section of the mockup, as the panel offers it: a part, and whether it is shown. */
export interface IdeaSection {
    part: IdeaPart;
    on: boolean;
}

/** The sections these answers lay out, from the top of the frame down. A kind's main part is not one. */
export const ideaSections = (answers: IdeaAnswers, off: readonly string[] = []): IdeaSection[] => {
    const hidden = knownOff(off);
    return buildMockup(answers).places.flatMap(({ part }) =>
        part && isSection(part) ? [{ part, on: !hidden.includes(part.id) }] : []
    );
};

/** What a section's switch did, in words. */
export const sectionStatus = ({ name }: IdeaPart, on: boolean): string =>
    sentence(`${name} is ${on ? 'back on' : 'switched off'}`);

/** Which part has no switch, and why. Empty until the kind is known. */
export const keptSaid = (answers: IdeaAnswers): string => {
    const { kind, places } = buildMockup(answers);
    const main = places.find(({ part }) => part?.slot === 'main')?.part;
    return kind && main ? `${sentence(`${main.name} stays on`)} It is what ${kind.name} is for.` : '';
};

/** One of the four extras, as the panel offers it: the piece that switches it, and whether that piece is picked. */
export interface ExtraSwitch {
    extra: IdeaExtra;
    piece: IdeaPiece;
    on: boolean;
}

/** The four extras as switches. Each is on when its piece is among the picked ones. */
export const extraSwitches = (all: readonly IdeaPiece[], picked: readonly IdeaPiece[]): ExtraSwitch[] =>
    IDEA_EXTRAS.flatMap((extra) => {
        const piece = all.find(({ id }) => id === extra.piece);
        return piece ? [{ extra, piece, on: picked.some(({ id }) => id === piece.id) }] : [];
    });

/** The extra a piece adds to the mockup, if it has one. */
export const extraOf = (piece: IdeaPiece): IdeaExtra | undefined => IDEA_EXTRAS.find((extra) => extra.piece === piece.id);

/** What an extra's switch did, in words. */
export const extraStatus = ({ name }: IdeaExtra, on: boolean): string => sentence(`${name} is ${on ? 'added' : 'taken out'}`);

export interface IdeaLine {
    question: string;
    answer: string;
}

/**
 * What the idea contains, as plain lines: each question that has an answer, with that answer, and the
 * sections of this layout that are switched off.
 */
export const ideaSummary = (answers: IdeaAnswers, pieces: readonly IdeaPiece[], off: readonly string[] = []): IdeaLine[] => {
    const left = ideaSections(answers, off).filter(({ on }) => !on);
    const lines = (questions: readonly IdeaQuestion[]) =>
        known((id) => answers[id], questions).map(([{ prompt }, { label }]) => ({ question: prompt, answer: label }));
    return [
        ...lines(IDEA_QUESTIONS),
        ...(pieces.length
            ? [{ question: IDEA_EXTRAS_PROMPT, answer: pieces.map(({ label }) => label).join(', ') }]
            : []),
        ...lines(IDEA_DEEPER_QUESTIONS),
        ...(left.length
            ? [{ question: IDEA_TUNE_WORDS.off, answer: left.map(({ part }) => part.label).join(', ') }]
            : []),
    ];
};

/**
 * The business name as the mockup shows it: what was typed, up to the limit, with no spaces at the
 * ends and no runs of them inside. It is text and stays text. Nothing here puts it anywhere: the page
 * holds it in memory, and neither `ideaHref` nor `ideaEmail` is given it.
 */
export const ideaName = (typed: string): string => typed.slice(0, IDEA_NAME_LIMIT).replace(/\s+/g, ' ').trim();

const PARAM = 'with';
const OFF_PARAM = 'without';

/**
 * The address of an idea, such as "/showcase?kind=booking&mood=calm&with=bookings,payments&without=cards".
 * It holds names from our own lists and nothing else, so nothing a visitor types can end up in it.
 */
export const ideaHref = (
    pieces: readonly IdeaPiece[],
    answers: IdeaAnswers = {},
    off: readonly string[] = []
): string => {
    const params = Object.entries(knownAnswers(answers)).map(([id, choice]) => `${id}=${choice}`);
    if (pieces.length) params.push(`${PARAM}=${pieces.map(({ id }) => id).join(',')}`);
    const hidden = knownOff(off);
    if (hidden.length) params.push(`${OFF_PARAM}=${hidden.join(',')}`);
    return params.length ? `/showcase?${params.join('&')}` : '/showcase';
};

/** The sections an address switches off. Unknown names, repeats and main parts are ignored. */
export const offFromParams = (params: Pick<URLSearchParams, 'get'>): IdeaPartId[] =>
    knownOff((params.get(OFF_PARAM) ?? '').split(','));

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
