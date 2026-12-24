'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PROJECT_LIST } from '@/constants/projectList';
import ProjectCard from './ProjectCard';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Panel, PanelHeaderTemplateOptions } from 'primereact/panel';
import { pointerLight } from '@/effects/pointerLight';
import { CATEGORY_LABEL, STATUS_LABEL, filterProjects } from '@/lib/projects';
import { ProjectModel } from '@/types';

const CATEGORY_OPTIONS = [
    { label: 'All categories', value: null },
    ...Object.entries(CATEGORY_LABEL).map(([value, label]) => ({ label, value })),
];

const STATUS_OPTIONS = [
    { label: 'All statuses', value: null },
    ...Object.entries(STATUS_LABEL).map(([value, label]) => ({ label, value })),
];

/** Filterable, responsive grid of project cards. */
const ProjectGrid = () => {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState<ProjectModel['category'] | null>(
        null
    );
    const [status, setStatus] = useState<ProjectModel['status'] | null>(null);

    const gallery = useRef<HTMLDivElement>(null);
    useEffect(() => pointerLight(gallery.current!, '.project-card'), []);

    // Derived state: computed during render, no effect needed.
    const filteredProjects = useMemo(
        () => filterProjects(PROJECT_LIST, { search, category, status }),
        [search, category, status]
    );

    const clearFilters = () => {
        setSearch('');
        setCategory(null);
        setStatus(null);
    };

    const headerTemplate = (options: PanelHeaderTemplateOptions) => (
        <div
            className={`${options.className} flex justify-content-between align-items-center`}
        >
            <span className='font-bold text-white'>Filter projects</span>
            {options.togglerElement}
        </div>
    );

    return (
        <div ref={gallery} className='project-gallery fade-in-up'>
            <header className='text-center mb-6'>
                <h1 className='text-4xl font-bold text-white mb-3'>
                    Our Projects
                </h1>
                <p className='project-gallery__intro text-lg mx-auto'>
                    Explore our diverse portfolio of innovative projects, from
                    web applications to AI solutions
                </p>
                <p className='project-gallery__intro mx-auto'>
                    Most of our software is private to the clients who
                    commissioned it. The projects shown here are public sites
                    and examples.
                </p>
            </header>

            <Panel
                header='Filter projects'
                headerTemplate={headerTemplate}
                toggleable
                collapsed
                className='filter-panel mb-5'
            >
                <div className='grid align-items-end'>
                    <div className='col-12 md:col-3 flex flex-column gap-2'>
                        <label htmlFor='project-search' className='text-sm font-medium'>
                            Search
                        </label>
                        <InputText
                            id='project-search'
                            type='search'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder='Title, description or tech'
                            className='w-full'
                        />
                    </div>
                    <div className='col-12 md:col-3 flex flex-column gap-2'>
                        <label htmlFor='project-category' className='text-sm font-medium'>
                            Category
                        </label>
                        <Dropdown
                            inputId='project-category'
                            value={category}
                            onChange={(e) => setCategory(e.value)}
                            options={CATEGORY_OPTIONS}
                            optionLabel='label'
                            optionValue='value'
                            placeholder='All categories'
                            className='w-full'
                        />
                    </div>
                    <div className='col-12 md:col-3 flex flex-column gap-2'>
                        <label htmlFor='project-status' className='text-sm font-medium'>
                            Status
                        </label>
                        <Dropdown
                            inputId='project-status'
                            value={status}
                            onChange={(e) => setStatus(e.value)}
                            options={STATUS_OPTIONS}
                            optionLabel='label'
                            optionValue='value'
                            placeholder='All statuses'
                            className='w-full'
                        />
                    </div>
                    <div className='col-12 md:col-3'>
                        <Button
                            label='Clear filters'
                            icon='pi pi-refresh'
                            outlined
                            className='w-full'
                            onClick={clearFilters}
                        />
                    </div>
                </div>
            </Panel>

            <p className='text-center mb-4' role='status' aria-live='polite'>
                Showing {filteredProjects.length} of {PROJECT_LIST.length}{' '}
                projects
            </p>

            {filteredProjects.length > 0 ? (
                <ul className='projects-grid'>
                    {filteredProjects.map((project, index) => (
                        <li
                            key={project.id}
                            className='fade-in-up'
                            style={{ animationDelay: `${index * 80}ms` }}
                        >
                            <ProjectCard project={project} />
                        </li>
                    ))}
                </ul>
            ) : (
                <div className='text-center py-6'>
                    <p className='text-lg mb-4'>No projects match those filters.</p>
                    <Button
                        label='Clear filters'
                        icon='pi pi-refresh'
                        outlined
                        onClick={clearFilters}
                    />
                </div>
            )}
        </div>
    );
};

export default ProjectGrid;
