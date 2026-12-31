'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import QuestionStep from '@/components/questions/QuestionStep';
import { PORTAL_WORDS, type Intake } from '@/constants/portalIntake';
import { answerWords, answeredCount, intakeExport, intakeJson, intakeMarkdown, keptValue } from '@/lib/portal';
import { download } from './download';
import { openBrowserStore, usePortal, type OpenStore } from './usePortal';

interface DecisionsProps {
    intake: Intake;
    /** Where the answers are kept. A test hands in its own. */
    open?: OpenStore;
}

/**
 * "Your decisions": every question with its answer. "Change" opens one question in place, and its
 * answer is a draft until "Save". The two downloads are made in the page from the same answers.
 */
const Decisions = ({ intake, open = openBrowserStore }: DecisionsProps) => {
    const { questions } = intake;
    const { record, said, save } = usePortal(open);
    // The question being changed, and its answer so far.
    const [editing, setEditing] = useState<{ question: string; value: string }>();
    const list = useRef<HTMLOListElement>(null);
    // The question whose "Change" button gets the keyboard back once it closes.
    const closed = useRef<string>(undefined);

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

    if (!record) {
        return (
            <section className='portal-decisions' data-portal='decisions'>
                <p role='status'>{said || PORTAL_WORDS.loading}</p>
            </section>
        );
    }

    const answered = answeredCount(intake, record);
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

            <div className='portal-downloads'>
                <h2>Keep a copy</h2>
                <p>Both files hold the same answers. They are made here, in your browser.</p>
                <div className='portal-actions'>
                    <Button
                        type='button'
                        label='Download as Markdown'
                        icon='pi pi-download'
                        outlined
                        onClick={() => download('intake.md', 'text/markdown', intakeMarkdown(exported()))}
                    />
                    <Button
                        type='button'
                        label='Download as JSON'
                        icon='pi pi-download'
                        outlined
                        onClick={() => download('intake.json', 'application/json', intakeJson(exported()))}
                    />
                </div>
            </div>

            <p role='status' className='portal-status'>
                {said}
            </p>
        </section>
    );
};

export default Decisions;
