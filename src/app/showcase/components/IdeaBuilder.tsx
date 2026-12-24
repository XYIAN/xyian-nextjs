'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState, type FocusEvent } from 'react';
import { Button } from 'primereact/button';
import { IDEA_PIECES, type IdeaPiece } from '@/constants/ideaPieces';
import { PROJECT_LIST } from '@/constants/projectList';
import { ideaEmail, ideaHref, matchProjects, pickPieces, piecesFromParams } from '@/lib/ideas';
import { STATUS_LABEL, projectHref } from '@/lib/projects';

const SURPRISE_SIZE = 3;
const names = (pieces: readonly IdeaPiece[]) => pieces.map(({ label }) => label).join(', ');

/**
 * Firefox leaves a focused piece half hidden behind the pinned sketch. Keyboard focus only: moving
 * the page during a click could make the click miss.
 */
const revealOnKeyboardFocus = ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
    if (currentTarget.matches(':focus-visible')) currentTarget.scrollIntoView({ block: 'nearest' });
};

const CopyLink = ({ href }: { href: string }) => {
    // Remembers which idea the message is about, so it goes away when the idea changes.
    const [result, setResult] = useState<{ href: string; message: string }>();

    const copy = async () => {
        const address = new URL(href, window.location.origin).toString();
        const message = await navigator.clipboard.writeText(address).then(
            () => 'Link copied.',
            () => 'Could not copy. The link is in your address bar.'
        );
        setResult({ href, message });
    };

    return (
        <div className='idea-copy'>
            <Button type='button' label='Copy link' icon='pi pi-link' text onClick={copy} />
            <span aria-live='polite'>{result?.href === href && result.message}</span>
        </div>
    );
};

/** Pick pieces on one side; the sketch, matching projects and an email grow on the other. */
const IdeaBoard = ({ start }: { start: readonly IdeaPiece[] }) => {
    const [picked, setPieces] = useState(start);
    const matches = matchProjects(PROJECT_LIST, picked);

    // The address follows, so a link or a reload brings the idea back. Replaced, not pushed: Back leaves the page.
    const setPicked = (pieces: readonly IdeaPiece[]) => {
        setPieces(pieces);
        window.history.replaceState(null, '', ideaHref(pieces));
    };

    // A new piece goes last, so it always lands at the end of the sketch.
    const toggle = (piece: IdeaPiece) =>
        setPicked(picked.includes(piece) ? picked.filter((p) => p !== piece) : [...picked, piece]);

    return (
        <div className='idea'>
            <fieldset className='idea-pieces'>
                <legend>What should it do?</legend>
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
                        onClick={() => setPicked(pickPieces(IDEA_PIECES, SURPRISE_SIZE))}
                    />
                    <Button type='button' label='Start over' text onClick={() => setPicked([])} />
                </div>
            </fieldset>

            <div className='idea-side'>
                {/* A drawing of the app. The status line below says the same in words. */}
                <div className='idea-sketch' aria-hidden='true'>
                    <div className='idea-sketch__bar' />
                    <div className='idea-sketch__blocks'>
                        {picked.map(({ id, icon, label }) => (
                            <div key={id} className='idea-sketch__block'>
                                <i className={`pi ${icon}`} />
                                <span>{label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <section className='idea-result' aria-labelledby='idea-result-title'>
                    <h2 id='idea-result-title'>Your idea</h2>
                    <p role='status'>
                        {picked.length === 0
                            ? 'Nothing here yet. Pick a piece to start.'
                            : `${names(picked)}. ${matches.length} ${matches.length === 1 ? 'project' : 'projects'} like it.`}
                    </p>

                    {picked.length > 0 && (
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
                            <a className='idea-send' href={ideaEmail(picked)}>
                                <i className='pi pi-envelope' aria-hidden='true' />
                                Email us this idea
                            </a>
                            <CopyLink href={ideaHref(picked)} />
                        </>
                    )}
                </section>
            </div>
        </div>
    );
};

const IdeaFromAddress = () => <IdeaBoard start={piecesFromParams(useSearchParams(), IDEA_PIECES)} />;

// The page is built ahead of time, before any address is known, so it starts with an empty board.
const IdeaBuilder = () => (
    <Suspense fallback={<IdeaBoard start={[]} />}>
        <IdeaFromAddress />
    </Suspense>
);

export default IdeaBuilder;
