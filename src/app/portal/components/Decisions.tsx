'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import QuestionStep from '@/components/questions/QuestionStep';
import { PORTAL_WORDS, type Intake } from '@/constants/portalIntake';
import { SITE } from '@/constants/site';
import {
    answerWords,
    answeredCount,
    intakeAnswers,
    intakeEmail,
    intakeExport,
    intakeJson,
    intakeMarkdown,
    keptValue,
} from '@/lib/portal';
import { download } from './download';
import { openBrowserStore, usePortal, type OpenStore } from './usePortal';

interface DecisionsProps {
    intake: Intake;
    /** Where the answers are kept. A test hands in its own. */
    open?: OpenStore;
}

/**
 * "Your decisions": every question with its answer. "Change" opens one question in place, and its
 * answer is a draft until "Save". Under the list, the same answers can be sent from the client's own
 * mail, downloaded, or removed from the device. All of it is made in the page.
 */
const Decisions = ({ intake, open = openBrowserStore }: DecisionsProps) => {
    // The generic five keep the name their files always had; another set says which it is.
    const fileName = intake.id === 'website' ? 'intake' : `intake-${intake.id}`;
    const { questions } = intake;
    const { record, said, save, clear } = usePortal(open);
    // The question being changed, and its answer so far.
    const [editing, setEditing] = useState<{ question: string; value: string }>();
    const list = useRef<HTMLOListElement>(null);
    // The question whose "Change" button gets the keyboard back once it closes.
    const closed = useRef<string>(undefined);
    // "Forget my answers" asks once, in place, before anything is removed.
    const [asking, setAsking] = useState(false);
    const device = useRef<HTMLDivElement>(null);
    const askId = useId();
    // Where the keyboard goes once the asking is over: back to the button, or to the heading when it is gone.
    const after = useRef<'button' | 'heading'>(undefined);

    const changing = editing?.question;
    useEffect(() => {
        const row = (id?: string) => list.current?.children[questions.findIndex((question) => question.id === id)];
        if (changing) {
            const within = row(changing);
            (within?.querySelector<HTMLElement>(':checked') ?? within?.querySelector<HTMLElement>('input, textarea'))?.focus();
        } else if (closed.current) {
            row(closed.current)?.querySelector<HTMLElement>('button')?.focus();
            closed.current = undefined;
        }
    }, [changing, questions]);

    const kept = record ? answeredCount(intake, record) : 0;
    useEffect(() => {
        if (asking) device.current?.querySelector<HTMLElement>('[role="group"]')?.focus();
        else if (after.current) {
            device.current?.querySelector<HTMLElement>(after.current === 'button' ? 'button' : 'h2')?.focus();
            after.current = undefined;
        }
    }, [asking, kept]);

    if (!record) {
        return (
            <section className='portal-decisions' data-portal='decisions'>
                <p role='status'>{said || PORTAL_WORDS.loading}</p>
            </section>
        );
    }

    const answered = kept;
    const mail = intakeEmail(intakeAnswers(intake, record), SITE.email);
    const forget = async () => {
        if (!(await clear())) return;
        setEditing(undefined);
        after.current = 'heading';
        setAsking(false);
    };
    const close = () => {
        closed.current = changing;
        setEditing(undefined);
    };
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (editing && (await save(editing.question, editing.value))) close();
    };
    const exported = () => intakeExport(intake, record, new Date());

    return (
        <section className='portal-decisions' data-portal='decisions' data-ready=''>
            <p className='portal-progress'>
                {answered} of {questions.length} answered.{' '}
                {answered < questions.length && (
                    <Link href='/portal' prefetch={false} className='portal-link'>
                        Answer the rest
                    </Link>
                )}
            </p>

            <ol ref={list} className='portal-decisions__list'>
                {questions.map((question) => {
                    const kept = keptValue(record, question.id);
                    const words = answerWords(question, kept);
                    return changing === question.id ? (
                        <li key={question.id} data-question={question.id}>
                            <form className='portal-step' onSubmit={submit} noValidate>
                                <QuestionStep
                                    question={question}
                                    answer={editing?.value}
                                    onAnswer={(value) => setEditing({ question: question.id, value })}
                                />
                                <div className='portal-actions'>
                                    <Button type='submit' label='Save' />
                                    <Button type='button' label='Cancel' text onClick={close} />
                                </div>
                            </form>
                        </li>
                    ) : (
                        <li key={question.id} data-question={question.id}>
                            <h2>{question.prompt}</h2>
                            {/* Typed text is shown as text: React writes it into the page as characters, never as markup. */}
                            <p className='portal-answer' data-empty={words ? undefined : ''}>
                                {words ?? PORTAL_WORDS.none}
                            </p>
                            <Button
                                type='button'
                                label='Change'
                                aria-label={`Change: ${question.prompt}`}
                                outlined
                                onClick={() => setEditing({ question: question.id, value: kept ?? '' })}
                            />
                        </li>
                    );
                })}
            </ol>

            <div className='portal-more portal-send'>
                <h2>{PORTAL_WORDS.send.title}</h2>
                {answered ? (
                    <>
                        <p>{PORTAL_WORDS.send.about(SITE.email)}</p>
                        {!mail.whole && <p className='portal-send__long'>{PORTAL_WORDS.send.long}</p>}
                        <div className='portal-actions'>
                            {/* A link, because that is what it is: the browser hands it to the client's mail app. */}
                            <a className='p-button p-component p-button-outlined portal-mail' href={mail.href}>
                                <span className='p-button-icon p-button-icon-left pi pi-envelope' aria-hidden='true' />
                                <span className='p-button-label'>{PORTAL_WORDS.send.button}</span>
                            </a>
                        </div>
                    </>
                ) : (
                    <p>{PORTAL_WORDS.send.none}</p>
                )}
            </div>

            <div className='portal-more portal-downloads'>
                <h2>Keep a copy</h2>
                <p>Both files hold the same answers. They are made here, in your browser.</p>
                <div className='portal-actions'>
                    <Button
                        type='button'
                        label='Download as Markdown'
                        icon='pi pi-download'
                        outlined
                        onClick={() => download(`${fileName}.md`, 'text/markdown', intakeMarkdown(exported()))}
                    />
                    <Button
                        type='button'
                        label='Download as JSON'
                        icon='pi pi-download'
                        outlined
                        onClick={() => download(`${fileName}.json`, 'application/json', intakeJson(exported()))}
                    />
                </div>
            </div>

            <div ref={device} className='portal-more portal-device'>
                <h2 tabIndex={-1}>{PORTAL_WORDS.device.title}</h2>
                {answered ? (
                    <>
                        <p>{PORTAL_WORDS.device.about}</p>
                        {asking ? (
                            <div role='group' aria-labelledby={askId} tabIndex={-1} className='portal-forget'>
                                <p id={askId} className='portal-forget__ask'>
                                    {PORTAL_WORDS.device.ask(answered)}
                                </p>
                                <div className='portal-actions'>
                                    <Button type='button' label={PORTAL_WORDS.device.yes} outlined onClick={forget} />
                                    <Button
                                        type='button'
                                        label={PORTAL_WORDS.device.no}
                                        onClick={() => {
                                            after.current = 'button';
                                            setAsking(false);
                                        }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className='portal-actions'>
                                <Button
                                    type='button'
                                    label={PORTAL_WORDS.device.forget}
                                    icon='pi pi-trash'
                                    outlined
                                    onClick={() => setAsking(true)}
                                />
                            </div>
                        )}
                    </>
                ) : (
                    <p>{PORTAL_WORDS.device.none}</p>
                )}
            </div>

            <p role='status' className='portal-status'>
                {said}
            </p>
        </section>
    );
};

export default Decisions;
