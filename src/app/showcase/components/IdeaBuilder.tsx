'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import QuestionStep from '@/components/questions/QuestionStep';
import { revealOnKeyboardFocus } from '@/components/questions/reveal';
import { IDEA_PARTS, type IdeaPartId, type IdeaStage } from '@/constants/ideaParts';
import { IDEA_EXTRAS_PROMPT, IDEA_PIECES, type IdeaPiece } from '@/constants/ideaPieces';
import { IDEA_DEEPER_QUESTIONS, IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { PROJECT_LIST } from '@/constants/projectList';
import { DONE, EXTRAS, isReady, nextStep, startStep } from '@/lib/ideaFlow';
import {
    answersFromParams,
    buildMockup,
    extraOf,
    extraStatus,
    extraSwitches,
    ideaEmail,
    ideaHref,
    ideaName,
    ideaSections,
    ideaSummary,
    keptSaid,
    matchProjects,
    mockupStatus,
    offFromParams,
    pickAnswers,
    pickPieces,
    piecesFromParams,
    sectionStatus,
    stageFromParams,
    stageMockup,
    toggleOff,
    type IdeaAnswers,
} from '@/lib/ideas';
import { STATUS_LABEL, projectHref } from '@/lib/projects';
import Mockup from './Mockup';
import StageSwitch from './StageSwitch';
import StepSwatches from './StepSwatches';
import TunePanel from './TunePanel';

const SURPRISE_SIZE = 3;
const ASKED = [...IDEA_QUESTIONS, ...IDEA_DEEPER_QUESTIONS];
const names = (pieces: readonly IdeaPiece[]) => pieces.map(({ label }) => label).join(', ');

interface Idea {
    answers: IdeaAnswers;
    pieces: readonly IdeaPiece[];
    /** The sections switched off, by the ids of their parts. */
    off: readonly IdeaPartId[];
}
const NO_IDEA: Idea = { answers: {}, pieces: [], off: [] };

/** The picked pieces, and how many projects show them, as the status line says it. */
const piecesSaid = (pieces: readonly IdeaPiece[]) => {
    const matches = matchProjects(PROJECT_LIST, pieces).length;
    return pieces.length
        ? `${names(pieces)}. ${matches || 'No'} ${matches === 1 ? 'project' : 'projects'} like it${matches ? '' : ' yet'}.`
        : '';
};

/** A whole idea in words: for one that arrives by link, or all at once. */
const ideaSaid = ({ answers, pieces, off }: Idea) =>
    [
        mockupStatus(answers),
        piecesSaid(pieces),
        ...ideaSections(answers, off).flatMap(({ part, on }) => (on ? [] : sectionStatus(part, false))),
    ]
        .filter(Boolean)
        .join(' ');

const CopyLink = ({ href }: { href: string }) => {
    const [message, setMessage] = useState('');

    const copy = async () => {
        try {
            // Throws at once on plain http, where the browser has no clipboard.
            await navigator.clipboard.writeText(new URL(href, window.location.origin).toString());
            setMessage('Link copied.');
        } catch {
            setMessage('Could not copy. The link is in your address bar.');
        }
    };

    return (
        <div className='idea-copy'>
            <Button type='button' label='Copy link' icon='pi pi-link' text onClick={copy} />
            <span aria-live='polite'>{message}</span>
        </div>
    );
};

/**
 * Holds the idea, which is the answers and the picked pieces, and the step in view. One question at a
 * time is on one side; the mockup, matching projects and an email grow on the other. What a step leads
 * to is decided in `lib/ideaFlow`, and what the answers draw in `lib/ideas`.
 *
 * `view` is the owner's: set when the address asked to see the mockup in one stage. It is no part of
 * the idea, so the address drops it at the next answer while the switch stays.
 */
const IdeaBoard = ({ start, view }: { start: Idea; view?: IdeaStage }) => {
    const [{ answers, pieces: picked, off }, setIdea] = useState(start);
    const [step, setStep] = useState(() => startStep(start.answers));
    // The business name, as typed. It lives here and nowhere else: not in the address, the link, the
    // email or the browser's storage, so a reload forgets it.
    const [name, setName] = useState('');
    // What the last change did, in words. An idea from a link is said whole.
    const [said, setSaid] = useState(() => ideaSaid(start));
    const [stage, setStage] = useState(view);
    const panel = useRef<HTMLDivElement>(null);
    const side = useRef<HTMLDivElement>(null);
    const moved = useRef(false);
    // The parts the last answer inked, until they have been brought into view.
    const landed = useRef<string[]>([]);
    // The extra the last switch added, until it has been brought into view.
    const added = useRef<string>(undefined);

    const mockup = stageMockup(buildMockup(answers, { off, pieces: picked }), stage);
    const matches = matchProjects(PROJECT_LIST, picked);
    const href = ideaHref(picked, answers, off);
    const summary = ideaSummary(answers, picked, off);
    const question = ASKED.find(({ id }) => id === step);
    const isMain = IDEA_QUESTIONS.some(({ id }) => id === step);
    // After question 4, and only then, the visitor chooses to see the mockup or to go deeper.
    const offered = isMain && isReady(answers);
    const after = nextStep(step, answers);

    // The address follows, so a link or a reload brings the idea back. Replaced, not pushed: Back leaves the page.
    const change = (idea: Idea, words: string) => {
        setIdea(idea);
        setSaid(words);
        window.history.replaceState(null, '', ideaHref(idea.pieces, idea.answers, idea.off));
    };

    const go = (to: string) => {
        moved.current = true;
        setStep(to);
    };

    // A new step takes the place of the last one, and of the button that led to it. Focus goes to the
    // answer already given, or else to the first thing in the new step, so a keyboard carries straight on.
    // When the questions end that is the heading, not the colour mood chosen in the panel under it.
    // It is brought clear of the pinned sketch too: Firefox does not do that after a click.
    useEffect(() => {
        if (!moved.current) return;
        moved.current = false;
        const given = step === DONE ? null : panel.current?.querySelector<HTMLElement>('input[type="radio"]:checked');
        const first = given ?? panel.current?.querySelector<HTMLElement>('input, [tabindex="-1"]');
        first?.focus();
        first?.scrollIntoView?.({ block: 'nearest' });
    }, [step]);

    const answer = (id: string, choice: string) => {
        const next = { ...answers, [id]: choice };
        const had = buildMockup(answers).parts;
        landed.current = buildMockup(next)
            .parts.filter((part) => !had.includes(part))
            .map((part) => part.id);
        change({ answers: next, pieces: picked, off }, mockupStatus(next, answers));
    };

    // An answer is seen to land: where the mockup is taller than the window, the page moves just far
    // enough to show the part that was inked. Where the part is in view already, nothing moves.
    useEffect(() => {
        const last = landed.current.pop();
        landed.current = [];
        if (last) side.current?.querySelector(`[data-part='${last}']`)?.scrollIntoView?.({ block: 'nearest' });
    }, [answers]);

    // A new piece goes last, so it always lands at the end of the sketch. Four of the pieces also add
    // an extra to the mockup: that is said first, and the extra is brought into view.
    const toggle = (piece: IdeaPiece) => {
        const adding = !picked.includes(piece);
        const pieces = adding ? [...picked, piece] : picked.filter((p) => p !== piece);
        const extra = extraOf(piece);
        added.current = adding ? extra?.id : undefined;
        change(
            { answers, pieces, off },
            [extra && extraStatus(extra, adding), piecesSaid(pieces) || ideaSaid({ answers, pieces, off })]
                .filter(Boolean)
                .join(' ')
        );
    };

    // Where the mockup is beside the panel, an extra that was added is shown. In one column the page
    // stays where it is, so that the next switch is still under the finger.
    useEffect(() => {
        const id = added.current;
        added.current = undefined;
        if (id && window.matchMedia?.('(min-width: 62em)').matches) {
            side.current?.querySelector(`[data-extra='${id}']`)?.scrollIntoView?.({ block: 'nearest' });
        }
    }, [picked]);

    // A section goes out of the mockup or comes back. A kind's main part has no switch.
    const toggleSection = (id: IdeaPartId) => {
        const next = toggleOff(off, id);
        const part = IDEA_PARTS.find((part) => part.id === id);
        change({ answers, pieces: picked, off: next }, part ? sectionStatus(part, !next.includes(id)) : '');
    };

    const surprise = () => {
        const idea = { answers: pickAnswers(IDEA_QUESTIONS), pieces: pickPieces(IDEA_PIECES, SURPRISE_SIZE), off: [] };
        change(idea, ideaSaid(idea));
        go(DONE);
    };

    const startOver = () => {
        setName('');
        change(NO_IDEA, '');
        go(startStep(NO_IDEA.answers));
    };

    return (
        <div className='idea' data-step={step}>
            <div className='idea-main'>
                <StepSwatches
                    questions={IDEA_QUESTIONS}
                    answers={answers}
                    current={isMain ? step : undefined}
                    onChoose={go}
                />

                <div className='idea-panel' ref={panel}>
                    {question && (
                        <QuestionStep
                            key={question.id}
                            question={question}
                            answer={answers[question.id]}
                            onAnswer={(choice) => answer(question.id, choice)}
                        />
                    )}

                    {step === EXTRAS && (
                        <fieldset className='idea-pieces'>
                            <legend>{IDEA_EXTRAS_PROMPT}</legend>
                            <div className='idea-pieces__grid'>
                                {IDEA_PIECES.map((piece) => (
                                    <label key={piece.id} className='idea-piece'>
                                        <input
                                            type='checkbox'
                                            checked={picked.includes(piece)}
                                            onChange={() => toggle(piece)}
                                            onFocus={revealOnKeyboardFocus}
                                        />
                                        <i className={`pi ${piece.icon}`} aria-hidden='true' />
                                        <span className='idea-piece__label'>{piece.label}</span>
                                        <span className='idea-piece__hint'>{piece.hint}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    )}

                    {step === DONE && (
                        <div className='idea-done'>
                            <h2 tabIndex={-1}>Your mockup is ready</h2>
                            <p>Choose a number above to change an answer. When it looks right, send it to us.</p>
                            <TunePanel
                                name={name}
                                onName={setName}
                                mood={answers.mood}
                                onMood={(mood) => answer('mood', mood)}
                                sections={ideaSections(answers, off)}
                                kept={keptSaid(answers)}
                                onSection={toggleSection}
                                extras={extraSwitches(IDEA_PIECES, picked)}
                                onExtra={toggle}
                            />
                        </div>
                    )}

                    {step !== DONE && (
                        <div className='idea-panel__actions'>
                            {/* Each button has a key of its own. Without one, the greyed "Next" would turn into
                                "See it now" in place, and its colours would fade from one to the other. */}
                            {offered ? (
                                <>
                                    <Button key='see' type='button' label='See it now' icon='pi pi-eye' onClick={() => go(DONE)} />
                                    <Button key='deeper' type='button' label='Go a little deeper' outlined onClick={() => go(EXTRAS)} />
                                </>
                            ) : isMain ? (
                                // Stays in place while a question waits for its answer, so the row does not jump.
                                <Button
                                    key='next'
                                    type='button'
                                    label='Next'
                                    icon='pi pi-arrow-right'
                                    iconPos='right'
                                    disabled={!answers[step]}
                                    onClick={() => go(after)}
                                />
                            ) : after !== DONE ? (
                                // The deeper questions are optional: each can be passed by.
                                <>
                                    <Button
                                        key='next'
                                        type='button'
                                        label='Next'
                                        icon='pi pi-arrow-right'
                                        iconPos='right'
                                        onClick={() => go(after)}
                                    />
                                    <Button key='pass' type='button' label='See it now' text onClick={() => go(DONE)} />
                                </>
                            ) : (
                                <Button key='see' type='button' label='See it now' icon='pi pi-eye' onClick={() => go(DONE)} />
                            )}
                        </div>
                    )}
                </div>

                <div className='idea-actions'>
                    <Button type='button' label='Surprise me' icon='pi pi-refresh' outlined onClick={surprise} />
                    <Button type='button' label='Start over' text onClick={startOver} />
                </div>
            </div>

            <div className='idea-side' ref={side}>
                {stage && <StageSwitch stage={stage} onChange={setStage} />}
                {/* The project as a sketch to try. The status line below says each change in words. */}
                <Mockup mockup={mockup} name={ideaName(name)} onSay={setSaid}>
                    {picked.map(({ id, icon, label }) => (
                        <div key={id} className='idea-sketch__block'>
                            <i className={`pi ${icon}`} />
                            <span>{label}</span>
                        </div>
                    ))}
                </Mockup>

                <section className='idea-result' aria-labelledby='idea-result-title'>
                    <h2 id='idea-result-title'>Your idea</h2>
                    <p role='status'>{said || 'Nothing here yet. Answer the question to start.'}</p>

                    {href !== '/showcase' && (
                        <>
                            <dl className='idea-summary'>
                                {summary.map((line) => (
                                    <div key={line.question}>
                                        <dt>{line.question}</dt>
                                        <dd>{line.answer}</dd>
                                    </div>
                                ))}
                            </dl>
                            {matches.length > 0 && (
                                <>
                                    <h3>Projects like it</h3>
                                    <ul className='idea-matches'>
                                        {matches.map(({ project, shared }) => (
                                            <li key={project.id}>
                                                <Link href={projectHref(project)}>{project.title}</Link>
                                                <span>
                                                    {names(shared)} · {STATUS_LABEL[project.status]}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                            <a className='idea-send' href={ideaEmail(picked, answers)}>
                                <i className='pi pi-envelope' aria-hidden='true' />
                                Email us this idea
                            </a>
                            {/* A new idea starts without the last one's message. */}
                            <CopyLink key={href} href={href} />
                        </>
                    )}
                </section>
            </div>
        </div>
    );
};

const IdeaFromAddress = () => {
    const params = useSearchParams();
    return (
        <IdeaBoard
            start={{
                answers: answersFromParams(params, ASKED),
                pieces: piecesFromParams(params, IDEA_PIECES),
                off: offFromParams(params),
            }}
            view={stageFromParams(params)}
        />
    );
};

// The page is built ahead of time, before any address is known. Until the real board is ready, an empty one
// holds its place; it is inert, because picks and focus there would be lost.
const IdeaBuilder = () => (
    <Suspense
        fallback={
            <div inert>
                <IdeaBoard start={NO_IDEA} />
            </div>
        }
    >
        <IdeaFromAddress />
    </Suspense>
);

export default IdeaBuilder;
