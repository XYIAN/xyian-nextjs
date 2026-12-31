'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import QuestionStep from '@/components/questions/QuestionStep';
import { PORTAL_WORDS, type Intake as Questions } from '@/constants/portalIntake';
import { answeredCount, keptValue } from '@/lib/portal';
import { firstOpen, nextOpen } from '@/lib/questionFlow';
import { openBrowserStore, usePortal, type OpenStore } from './usePortal';

interface IntakeProps {
    intake: Questions;
    /** Where the answers are kept. A test hands in its own. */
    open?: OpenStore;
}

/**
 * The questions, one at a time. It opens at the first one without an answer. What is typed is a draft
 * until "Save and continue" hands it to the store; an answer does not move on by itself. Which question
 * comes next is decided in `lib/questionFlow`.
 */
const Intake = ({ intake, open = openBrowserStore }: IntakeProps) => {
    const { questions } = intake;
    const { record, said, setSaid, save } = usePortal(open);
    // The question in view: the first one without an answer when the answers arrive, and after that only
    // where the client goes. Saving an answer must not move the page by itself.
    const [step, setStep] = useState<string>();
    // What is typed or picked, and for which question, until it is saved.
    const [draft, setDraft] = useState<{ question: string; value: string }>();
    const panel = useRef<HTMLElement>(null);
    const refocus = useRef(false);

    if (record && step === undefined) setStep(firstOpen(questions, record.answers));

    // After a move the new question gets the keyboard, so nobody has to look for it. Not on arrival.
    useEffect(() => {
        if (!refocus.current) return;
        refocus.current = false;
        const within = panel.current;
        (within?.querySelector<HTMLElement>(':checked') ?? within?.querySelector<HTMLElement>('input, textarea, h2'))?.focus();
    }, [step]);

    if (!record || step === undefined) {
        return (
            <section className='portal-intake' data-portal='intake'>
                <p role='status'>{said || PORTAL_WORDS.loading}</p>
            </section>
        );
    }

    const index = questions.findIndex(({ id }) => id === step);
    const question = questions[index];
    const kept = question && keptValue(record, question.id);
    const value = question && draft?.question === question.id ? draft.value : (kept ?? '');

    const go = (to: string) => {
        setStep(to);
        setDraft(undefined);
        refocus.current = true;
    };
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const next = await save(question.id, value);
        if (next) go(nextOpen(questions, question.id, next.answers));
    };
    const skip = () => {
        setSaid(PORTAL_WORDS.skipped);
        go(nextOpen(questions, question.id, record.answers));
    };

    return (
        <section ref={panel} className='portal-intake' data-portal='intake' data-ready=''>
            {question ? (
                <form className='portal-step' onSubmit={submit} noValidate>
                    <p className='portal-progress'>
                        Question {index + 1} of {questions.length}
                    </p>
                    <QuestionStep
                        key={question.id}
                        question={question}
                        answer={value}
                        onAnswer={(next) => setDraft({ question: question.id, value: next })}
                    />
                    <div className='portal-actions'>
                        {index > 0 && <Button type='button' label='Back' text onClick={() => go(questions[index - 1].id)} />}
                        <Button type='button' label='Skip for now' outlined onClick={skip} />
                        <Button
                            type='submit'
                            label='Save and continue'
                            icon='pi pi-arrow-right'
                            iconPos='right'
                            // Nothing typed and nothing kept: there is nothing to save.
                            disabled={!value.trim() && !kept}
                        />
                    </div>
                </form>
            ) : (
                <div className='portal-step'>
                    <h2 tabIndex={-1}>{PORTAL_WORDS.done}</h2>
                    <p>
                        {answeredCount(intake, record)} of {questions.length} answered.
                    </p>
                    {/* Not fetched ahead: while a client answers, the page asks the network for nothing. */}
                    <Link href='/portal/decisions' prefetch={false} className='portal-link'>
                        See your decisions
                    </Link>
                </div>
            )}
            <p role='status' className='portal-status'>
                {said}
            </p>
        </section>
    );
};

export default Intake;
