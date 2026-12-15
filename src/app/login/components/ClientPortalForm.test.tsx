import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { describe, expect, it } from 'vitest';
import { ClientPortalForm } from './ClientPortalForm';

const renderForm = () =>
    render(
        <>
            <ConfirmDialog />
            <ClientPortalForm />
        </>
    );

describe('ClientPortalForm', () => {
    it('keeps Login disabled until the token has 4+ characters', async () => {
        const user = userEvent.setup();
        renderForm();
        const login = screen.getByRole('button', { name: 'Login' });

        await user.type(screen.getByLabelText('XYS client token'), 'abc');
        expect(login).toBeDisabled();

        await user.type(screen.getByLabelText('XYS client token'), 'd');
        expect(login).toBeEnabled();
    });

    it('reports an unrecognised token when submitted with Enter', async () => {
        const user = userEvent.setup();
        renderForm();

        await user.type(screen.getByLabelText('XYS client token'), 'abcd1234{Enter}');
        expect(await screen.findByText('Invalid Client Token')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'support@xyian.com' })).toHaveAttribute(
            'href',
            'mailto:support@xyian.com'
        );
    });
});
