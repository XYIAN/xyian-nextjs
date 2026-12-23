'use client';
import { ConfirmDialog } from 'primereact/confirmdialog';

export const XYConfirmDialog = () => {
    return (
        <ConfirmDialog
            pt={{
                acceptButton: {
                    root: {
                        style: {
                            color: 'black',
                            backgroundColor: 'white',
                        },
                    },
                },
            }}
        />
    );
};
