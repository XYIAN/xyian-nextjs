import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import ProjectGrid from '@/components/projects/ProjectGrid';
import { XYSToTop } from '@/components/XYSToTop';

export const metadata: Metadata = pageMetadata({
    title: 'Project Gallery',
    description:
        'Web, mobile and AI projects built by XYIAN Software, filterable by category and status.',
    path: '/projectGallery',
});

const ProjectGallery = () => {
    return (
        <main>
            <div className='pt-6 px-4'>
                <ProjectGrid />
            </div>
            <XYSToTop />
        </main>
    );
};

export default ProjectGallery;
