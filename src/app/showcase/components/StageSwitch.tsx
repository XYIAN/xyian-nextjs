import { useId } from 'react';
import { IDEA_STAGES, type IdeaStage } from '@/constants/ideaParts';

interface StageSwitchProps {
    stage: IdeaStage;
    onChange: (stage: IdeaStage) => void;
}

/**
 * For the owner, to judge each look by itself: the whole mockup as blueprints, or inked, or as the
 * answers built it. It is shown only when the address asks for it with `stage=`, so a visitor is never
 * offered it.
 */
const StageSwitch = ({ stage, onChange }: StageSwitchProps) => {
    const label = useId();
    return (
        <div className='idea-stage' role='group' aria-labelledby={label}>
            <span id={label}>Owner&apos;s view</span>
            {IDEA_STAGES.map(({ id, label }) => (
                <button key={id} type='button' aria-pressed={id === stage} onClick={() => onChange(id)}>
                    {label}
                </button>
            ))}
        </div>
    );
};

export default StageSwitch;
