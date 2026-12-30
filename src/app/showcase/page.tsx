import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SHOWCASE_ENABLED } from '@/lib/ideas';
import { pageMetadata } from '@/lib/metadata';
import IdeaBuilder from './components/IdeaBuilder';

export const metadata: Metadata = {
    ...pageMetadata({
        title: 'Build Your Idea',
        description: 'Answer four questions, watch your site come together, and see projects like it.',
        path: '/showcase',
    }),
    // A prototype: keep it out of search results wherever it is switched on.
    robots: { index: false },
};

const Showcase = () => {
    if (!SHOWCASE_ENABLED) notFound();
    return (
        <main className='idea-page'>
            <h1>Build your idea</h1>
            <p className='idea-page__intro'>
                Answer four questions and watch your site come together. Then see projects that do the same.
            </p>
            <IdeaBuilder />
        </main>
    );
};

export default Showcase;
