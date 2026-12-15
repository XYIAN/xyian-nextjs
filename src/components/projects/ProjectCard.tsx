import Image from 'next/image';
import Link from 'next/link';
import { Tag } from 'primereact/tag';
import { ProjectModel } from '@/types/projectGalleryTypes';
import { STATUS_LABEL, STATUS_SEVERITY, projectHref } from '@/lib/projects';

interface ProjectCardProps {
    project: ProjectModel;
}

const MAX_TECH_TAGS = 3;
const MAX_FEATURES = 2;

/**
 * A project summary card. The whole card is one link to the project's detail page,
 * so it is reachable and activatable from the keyboard.
 */
const ProjectCard = ({ project }: ProjectCardProps) => {
    const extraTech = project.technologies.length - MAX_TECH_TAGS;
    const extraFeatures = project.features.length - MAX_FEATURES;

    return (
        <Link href={projectHref(project)} className='project-card'>
            <div className='project-card__media'>
                <Image
                    src={project.imgSrc || '/svg-logos/XYIAN_Primary.svg'}
                    alt=''
                    width={256}
                    height={256}
                    unoptimized
                />
                <Tag
                    value={STATUS_LABEL[project.status]}
                    severity={STATUS_SEVERITY[project.status]}
                    className='project-card__status'
                />
            </div>
            <div className='project-card__body'>
                <h2 className='project-card__title'>{project.title}</h2>
                <p className='project-card__category'>{project.category}</p>
                <p className='project-card__description'>
                    {project.description}
                </p>
                <ul className='project-card__tags' aria-label='Technologies'>
                    {project.technologies.slice(0, MAX_TECH_TAGS).map((tech) => (
                        <li key={tech}>
                            <Tag value={tech} severity='secondary' />
                        </li>
                    ))}
                    {extraTech > 0 && (
                        <li>
                            <Tag value={`+${extraTech} more`} severity='info' />
                        </li>
                    )}
                </ul>
                {project.features.length > 0 && (
                    <>
                        <p className='project-card__label'>Key features</p>
                        <ul className='project-card__features'>
                            {project.features
                                .slice(0, MAX_FEATURES)
                                .map((feature) => (
                                    <li key={feature}>
                                        <i className='pi pi-check' aria-hidden='true' />
                                        {feature}
                                    </li>
                                ))}
                            {extraFeatures > 0 && (
                                <li className='project-card__more'>
                                    +{extraFeatures} more features
                                </li>
                            )}
                        </ul>
                    </>
                )}
            </div>
        </Link>
    );
};

export default ProjectCard;
