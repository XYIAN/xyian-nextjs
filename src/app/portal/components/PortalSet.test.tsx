import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { VISION_INTERVIEW } from '@/constants/portalVision';

/** The two pages as a build with this setting makes them. The setting is read when a module is first loaded. */
const pages = async (set?: string) => {
    vi.resetModules();
    if (set !== undefined) vi.stubEnv('NEXT_PUBLIC_PORTAL_INTAKE', set);
    const [{ default: Portal }, { default: PortalDecisions }] = await Promise.all([import('../(pages)/page'), import('../(pages)/decisions/page')]);
    return { Portal, PortalDecisions };
};

afterEach(() => {
    vi.unstubAllEnvs();
    window.localStorage.clear();
});

describe('the set a build names', () => {
    it('is the one both pages ask: the vision interview', async () => {
        const { Portal, PortalDecisions } = await pages('vision');
        const { unmount } = render(<Portal />);
        expect(await screen.findByRole('textbox', { name: VISION_INTERVIEW.questions[0].prompt })).toBeInTheDocument();
        expect(screen.getByText(`Question 1 of ${VISION_INTERVIEW.questions.length}`)).toBeInTheDocument();
        unmount();
        render(<PortalDecisions />);
        expect(await screen.findByRole('heading', { name: VISION_INTERVIEW.questions.at(-1)!.prompt })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: PORTAL_INTAKE.questions[0].prompt })).not.toBeInTheDocument();
    });

    it('is the generic five when the build names none', async () => {
        const { Portal, PortalDecisions } = await pages();
        const { unmount } = render(<Portal />);
        expect(await screen.findByRole('textbox', { name: PORTAL_INTAKE.questions[0].prompt })).toBeInTheDocument();
        expect(screen.getByText(`Question 1 of ${PORTAL_INTAKE.questions.length}`)).toBeInTheDocument();
        unmount();
        render(<PortalDecisions />);
        expect(await screen.findByRole('heading', { name: PORTAL_INTAKE.questions.at(-1)!.prompt })).toBeInTheDocument();
    });

    it('keeps what is typed under the set it was typed for', async () => {
        const { Portal } = await pages('vision');
        window.localStorage.setItem('xyian-portal:website', JSON.stringify({ answers: { name: { value: 'Example Bakery', changed: '2027-03-01T10:00:00.000Z' } } }));
        render(<Portal />);
        // Nothing answered under the interview: it opens at its first question.
        expect(await screen.findByRole('textbox', { name: VISION_INTERVIEW.questions[0].prompt })).toHaveValue('');
    });

    it('keeps a new answer under the name of the set that asked for it, and under no other', async () => {
        const user = userEvent.setup();
        const { Portal } = await pages('vision');
        render(<Portal />);
        await user.type(await screen.findByRole('textbox', { name: VISION_INTERVIEW.questions[0].prompt }), 'A full shop on a Saturday.');
        await user.click(screen.getByRole('button', { name: 'Save and continue' }));
        await screen.findByText(`Question 2 of ${VISION_INTERVIEW.questions.length}`);
        expect(Object.keys(window.localStorage)).toEqual(['xyian-portal:vision']);
        expect(window.localStorage.getItem('xyian-portal:vision')).toContain('A full shop on a Saturday.');
    });
});
