'use client';

import { useState } from 'react';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { Password } from 'primereact/password';

const MIN_TOKEN_LENGTH = 4;

/**
 * Placeholder client-portal sign-in. There is no portal backend yet, so every
 * token is reported as unrecognised and the visitor is pointed at support.
 */
export const ClientPortalForm = () => {
    const [token, setToken] = useState('');
    const isValidLength = token.length >= MIN_TOKEN_LENGTH;

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isValidLength) return;
        confirmDialog({
            message: (
                <p className='text-center font-bold'>
                    The token you entered is not associated with any client
                    portals. Please try again or contact{' '}
                    <a
                        href='mailto:support@xyian.com'
                        className='underline cursor-pointer'
                    >
                        support@xyian.com
                    </a>
                </p>
            ),
            header: 'Invalid Client Token',
            acceptLabel: 'OKAY',
            rejectClassName: 'hidden',
        });
    };

    return (
        <form
            onSubmit={handleSubmit}
            className='flex justify-content-center align-items-center gap-2'
        >
            <label htmlFor='xys-token' className='sr-only'>
                XYS client token
            </label>
            <Password
                inputId='xys-token'
                placeholder='Enter XYS Token'
                toggleMask
                feedback={false}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                pt={{
                    root: {
                        style: {
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                        },
                    },
                    input: {
                        style: {
                            height: '2rem',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '.4rem',
                        },
                    },
                    showIcon: {
                        style: { alignSelf: 'center', fontSize: '1.2rem' },
                    },
                    hideIcon: {
                        style: { alignSelf: 'center', fontSize: '1.2rem' },
                    },
                }}
            />
            <Button
                type='submit'
                className='p-1 gap-1'
                style={{ backgroundColor: 'white', color: 'black' }}
                label='Login'
                disabled={!isValidLength}
                tooltipOptions={{ showOnDisabled: true, position: 'bottom' }}
                tooltip={
                    isValidLength
                        ? 'Enter XYS Unique Token'
                        : `XYS Tokens must be ${MIN_TOKEN_LENGTH} keys or more.`
                }
            />
        </form>
    );
};
