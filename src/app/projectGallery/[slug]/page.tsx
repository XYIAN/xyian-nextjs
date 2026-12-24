import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PROJECT_LIST } from '@/constants/projectList';
import { pageMetadata } from '@/lib/metadata';
import {
    CATEGORY_LABEL,
    STATUS_LABEL,
    getProjectBySlug,
    projectDate,
    projectHref,
    projectSlug,
} from '@/lib/projects';

interface ProjectPageProps {
    params: Promise<{ slug: string }>;
}

// Every project is known at build time; unknown slugs 404 instead of rendering on demand.
export const dynamicParams = false;

export function generateStaticParams() {
    return PROJECT_LIST.map((project) => ({
        slug: projectSlug(project.title),
    }));
}

export async function generateMetadata({
    params,
}: ProjectPageProps): Promise<Metadata> {
    const project = getProjectBySlug((await params).slug);
    if (!project) return {};
    return pageMetadata({
        title: project.title,
        description: project.description,
        path: projectHref(project),
    });
}

export default async function ProjectPage({ params }: ProjectPageProps) {
    const project = getProjectBySlug((await params).slug);
    if (!project) notFound();

    const links = [
        { href: project.url, label: 'Visit site' },
        { href: project.demoUrl, label: 'Live demo' },
        { href: project.githubUrl, label: 'Source on GitHub' },
    ].filter((link): link is { href: string; label: string } =>
        Boolean(link.href)
    );

    return (
        <main className='project-detail px-4 pt-8 pb-6'>
            <nav aria-label='Breadcrumb' className='mb-4'>
                <Link href='/projectGallery' className='gen-link'>
                    ← All projects
                </Link>
            </nav>
            <article className='project-detail__body'>
                <header className='flex flex-column md:flex-row align-items-center gap-4 mb-5'>
                    <Image
                        src={project.imgSrc || '/svg-logos/XYIAN_Primary.svg'}
                        alt=''
                        width={160}
                        height={160}
                        unoptimized
                        priority
                    />
                    <div className='text-center md:text-left'>
                        <h1 className='m-0 mb-2'>{project.title}</h1>
                        <p className='m-0 project-detail__meta'>
                            {CATEGORY_LABEL[project.category]} ·{' '}
                            {STATUS_LABEL[project.status]} · {projectDate(project)}
                        </p>
                    </div>
                </header>

                <p className='project-detail__lead'>{project.longDetails}</p>

                <section aria-labelledby='tech-heading' className='mt-5'>
                    <h2 id='tech-heading' className='text-xl'>
                        Technologies
                    </h2>
                    <ul className='project-detail__chips'>
                        {project.technologies.map((tech) => (
                            <li key={tech}>{tech}</li>
                        ))}
                    </ul>
                </section>

                {project.features.length > 0 && (
                    <section aria-labelledby='features-heading' className='mt-5'>
                        <h2 id='features-heading' className='text-xl'>
                            Key features
                        </h2>
                        <ul className='project-detail__features'>
                            {project.features.map((feature) => (
                                <li key={feature}>{feature}</li>
                            ))}
                        </ul>
                    </section>
                )}

                {links.length > 0 && (
                    <p className='mt-5 flex flex-wrap gap-3'>
                        {links.map((link) => (
                            <a
                                key={link.label}
                                href={link.href}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='gen-link'
                            >
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </article>
        </main>
    );
}
