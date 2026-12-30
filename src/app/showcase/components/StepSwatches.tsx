import type { IdeaQuestion } from '@/constants/ideaQuestions';
import type { IdeaAnswers } from '@/lib/ideas';

interface StepSwatchesProps {
    questions: readonly IdeaQuestion[];
    answers: IdeaAnswers;
    /** The id of the question in view, if one is. */
    current?: string;
    onChoose: (question: string) => void;
}

/**
 * Where a visitor is: one ink swatch for each question, filled once it has an answer. Choosing a swatch
 * goes to its question, to answer it or to change the answer. It keeps nothing itself.
 */
const StepSwatches = ({ questions, answers, current, onChoose }: StepSwatchesProps) => (
    <ol className='idea-steps' aria-label='Your answers'>
        {questions.map(({ id, choices }, index) => {
            const answer = choices.find((choice) => choice.id === answers[id]);
            return (
                <li key={id}>
                    <button
                        type='button'
                        className='idea-step'
                        data-answered={answer ? '' : undefined}
                        aria-current={id === current ? 'step' : undefined}
                        aria-label={`Question ${index + 1}: ${answer?.label ?? 'not answered yet'}`}
                        onClick={() => onChoose(id)}
                    >
                        {index + 1}
                    </button>
                </li>
            );
        })}
    </ol>
);

export default StepSwatches;
