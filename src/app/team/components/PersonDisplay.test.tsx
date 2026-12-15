import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PersonDisplay } from './PersonDisplay';

const member = {
    id: 1,
    name: 'Ada Lovelace',
    imageSrc: 'https://example.com/ada.png',
    position: 'Software Development',
    bio: 'Writes the first program.',
};

describe('PersonDisplay', () => {
    it('mounts the headshot immediately, hidden behind a skeleton until it loads', () => {
        const { container } = render(<PersonDisplay memberDetails={member} />);
        const img = screen.getByAltText('Headshot of Ada Lovelace');

        expect(container.querySelector('.p-skeleton')).toBeInTheDocument();
        fireEvent.load(img);
        expect(container.querySelector('.p-skeleton')).not.toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Headshot of Ada Lovelace' })).toBeVisible();
        expect(screen.getByText('Writes the first program.')).toBeInTheDocument();
    });

    it('falls back to an initial when the image fails', () => {
        render(<PersonDisplay memberDetails={member} />);
        fireEvent.error(screen.getByAltText('Headshot of Ada Lovelace'));

        expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveTextContent('A');
    });
});
