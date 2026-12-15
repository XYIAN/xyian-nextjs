import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PROJECT_LIST } from '@/constants/projectList';
import ProjectGrid from './ProjectGrid';

const total = PROJECT_LIST.length;

const openFilters = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Filter projects' }));
    return screen.findByLabelText('Search');
};

describe('ProjectGrid', () => {
    it('lists every project as a link to its detail page', () => {
        render(<ProjectGrid />);
        expect(screen.getByRole('status')).toHaveTextContent(
            `Showing ${total} of ${total} projects`
        );
        const link = screen.getByRole('link', { name: /XYIAN Fitness/ });
        expect(link).toHaveAttribute('href', '/projectGallery/xyian-fitness');
    });

    it('filters by search term and can clear filters', async () => {
        const user = userEvent.setup();
        render(<ProjectGrid />);

        await user.type(await openFilters(user), 'react native');
        expect(screen.getByRole('status')).toHaveTextContent(`Showing 1 of ${total}`);
        const [only] = screen.getAllByRole('link');
        expect(screen.getAllByRole('link')).toHaveLength(1);
        expect(only).toHaveAttribute('href', '/projectGallery/xyian-fitness');

        await user.click(screen.getAllByRole('button', { name: /clear filters/i })[0]);
        expect(screen.getByRole('status')).toHaveTextContent(
            `Showing ${total} of ${total}`
        );
    });

    it('shows an empty state when nothing matches', async () => {
        const user = userEvent.setup();
        render(<ProjectGrid />);

        await user.type(await openFilters(user), 'zzz-no-such-project');
        expect(screen.getByText('No projects match those filters.')).toBeInTheDocument();
        expect(screen.queryAllByRole('link')).toHaveLength(0);
    });
});
