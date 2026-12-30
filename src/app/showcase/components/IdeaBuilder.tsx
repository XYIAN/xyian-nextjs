'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Button } from 'primereact/button';
import { IDEA_PIECES, type IdeaPiece } from '@/constants/ideaPieces';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { PROJECT_LIST } from '@/constants/projectList';
import {
    answersFromParams,
    buildMockup,
    ideaEmail,
    ideaHref,
    matchProjects,
    mockupStatus,
    pickAnswers,
    pickPieces,
    piecesFromParams,
    type IdeaAnswers,
} from '@/lib/ideas';
import { STATUS_LABEL, projectHref } from '@/lib/projects';
import Mockup from './Mockup';
import QuestionStep from './QuestionStep';
import { revealOnKeyboardFocus } from './reveal';

const SURPRISE_SIZE = 3;
const names = (pieces: readonly IdeaPiece[]) => pieces.map(({ label }) => label).join(', ');

interface Idea {
    answers: IdeaAnswers;
    pieces: readonly IdeaPiece[];
}
const NO_IDEA: Idea = { answers: {}, pieces: [] };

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
 * Holds the idea: the answers and the picked pieces. A question and the pieces are on one side; the
 * mockup, matching projects and an email grow on the other.
 */
const IdeaBoard = ({ start }: { start: Idea }) => {
    const [{ answers, pieces: picked }, setIdeaState] = useState(start);
    const mockup = buildMockup(answers);
    const matches = matchProjects(PROJECT_LIST, picked);
    const href = ideaHref(picked, answers);
    const [question] = IDEA_QUESTIONS;

    // The address follows, so a link or a reload brings the idea back. Replaced, not pushed: Back leaves the page.
    const setIdea = (idea: Idea) => {
        setIdeaState(idea);
        window.history.replaceState(null, '', ideaHref(idea.pieces, idea.answers));
    };
    const setPicked = (pieces: readonly IdeaPiece[]) => setIdea({ answers, pieces });

    // A new piece goes last, so it always lands at the end of the sketch.
    const toggle = (piece: IdeaPiece) =>
        setPicked(picked.includes(piece) ? picked.filter((p) => p !== piece) : [...picked, piece]);

    const status = [
        mockupStatus(mockup),
        picked.length > 0 &&
            `${names(picked)}. ${matches.length || 'No'} ${matches.length === 1 ? 'project' : 'projects'} like it${matches.length ? '' : ' yet'}.`,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div className='idea'>
            <div className='idea-main'>
                <QuestionStep
                    question={question}
                    answer={answers[question.id]}
                    onAnswer={(choice) => setIdea({ answers: { ...answers, [question.id]: choice }, pieces: picked })}
                />

                <fieldset className='idea-pieces'>
                    <legend>What else should it do?</legend>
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
                    <div className='idea-pieces__actions'>
                        <Button
                            type='button'
                            label='Surprise me'
                            icon='pi pi-refresh'
                            outlined
                            onClick={() =>
                                setIdea({
                                    answers: pickAnswers(IDEA_QUESTIONS),
                                    pieces: pickPieces(IDEA_PIECES, SURPRISE_SIZE),
                                })
                            }
                        />
                        <Button type='button' label='Start over' text onClick={() => setIdea(NO_IDEA)} />
                    </div>
                </fieldset>
            </div>

            <div className='idea-side'>
                {/* A drawing of the project. The status line below says the same in words. */}
                <Mockup mockup={mockup}>
                    {picked.map(({ id, icon, label }) => (
                        <div key={id} className='idea-sketch__block'>
                            <i className={`pi ${icon}`} />
                            <span>{label}</span>
                        </div>
                    ))}
                </Mockup>

                <section className='idea-result' aria-labelledby='idea-result-title'>
                    <h2 id='idea-result-title'>Your idea</h2>
                    <p role='status'>{status || 'Nothing here yet. Answer the question to start.'}</p>

                    {status && (
                        <>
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
                answers: answersFromParams(params, IDEA_QUESTIONS),
                pieces: piecesFromParams(params, IDEA_PIECES),
            }}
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
