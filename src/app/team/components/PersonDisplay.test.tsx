import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PersonDisplay } from './PersonDisplay';

const member = {
    id: 1,
    name: 'Ada Lovelace',
    imageSrc: '/ada.png',
    position: 'Software Development',
    bio: 'Writes the first program.',
};

describe('PersonDisplay', () => {
    it('mounts the headshot immediately, hidden behind a skeleton until it loads', () => {
        const { container } = render(<PersonDisplay memberDetails={member} />);
        const img = screen.getByAltText('Headshot of Ada Lovelace');

        expect(container.querySelector('.p-skeleton')).toBeInTheDocument();
        // Visible before onLoad: a cached image may load before hydration attaches the handler.
        expect(img).toBeVisible();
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

    it('falls back when the image failed before React was ready to hear about it', () => {
        vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
        vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);
        render(<PersonDisplay memberDetails={member} />);

        expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveTextContent('A');
        vi.restoreAllMocks();
    });

    it('drops the skeleton when the image loaded before React was ready to hear about it', () => {
        vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
        vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(640);
        const { container } = render(<PersonDisplay memberDetails={member} />);

        expect(container.querySelector('.p-skeleton')).not.toBeInTheDocument();
        expect(screen.getByAltText('Headshot of Ada Lovelace')).toBeVisible();
        vi.restoreAllMocks();
    });
});
