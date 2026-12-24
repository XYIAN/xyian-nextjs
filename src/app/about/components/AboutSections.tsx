import { Card } from 'primereact/card';
import Image from 'next/image';
import Link from 'next/link';
import type {
    AboutSection,
    CardSection,
    HeroSection,
    PhotoSection,
    QuoteSection,
    SplitSection,
} from '@/types';

const Hero = ({ title, text, imageSrc, linkToTeam }: HeroSection) => (
    <div className='about-hero text-center py-8 px-6'>
        <Image
            width={150}
            height={150}
            src={imageSrc}
            alt=''
            className='about-hero__image mb-4'
        />
        <h1 className='text-4xl font-bold mb-4'>{title}</h1>
        <p className='text-lg leading-relaxed'>{text}</p>
        {linkToTeam && (
            <Link
                href='/team'
                className='about-hero__link p-button p-button-rounded p-button-outlined mt-5 inline-flex gap-2 no-underline'
            >
                See Our Team
                <i className='pi pi-arrow-right' aria-hidden='true' />
            </Link>
        )}
    </div>
);

const Split = ({ text, imageSrc, imageOnRight }: SplitSection) => (
    <div
        className={`about-split flex align-items-center py-6 px-4 flex-column gap-2 md:gap-6 ${
            imageOnRight ? 'md:flex-row-reverse' : 'md:flex-row'
        }`}
    >
        <div className='about-split__media flex-1'>
            <Image
                width={1024}
                height={1024}
                sizes='(min-width: 768px) 50vw, 16rem'
                src={imageSrc}
                alt=''
                className='about-split__image w-full'
            />
        </div>
        <div className='flex-1'>
            <p className='text-lg leading-relaxed text-center lg:text-left'>{text}</p>
        </div>
    </div>
);

const TextCard = ({ text }: CardSection) => (
    <div className='py-3 px-3'>
        <Card className='about-card text-center'>
            <i aria-hidden='true' className='about-card__icon pi pi-star text-4xl mb-4' />
            <p className='text-lg leading-relaxed'>{text}</p>
        </Card>
    </div>
);

const Quote = ({ title, text }: QuoteSection) => (
    <div className='about-quote text-center py-8 px-6'>
        <h2>{title}</h2>
        <p className='text-2xl leading-relaxed'>{text}</p>
    </div>
);

const Photo = ({ text, imageSrc }: PhotoSection) => (
    <div className='about-photo relative w-full'>
        <Image fill sizes='100vw' src={imageSrc} alt='' className='about-photo__image' />
        <div className='about-photo__overlay absolute top-0 left-0 w-full h-full flex align-items-center justify-content-center text-white text-center px-6'>
            <p className='text-lg leading-relaxed'>{text}</p>
        </div>
    </div>
);

const renderSection = (section: AboutSection) => {
    switch (section.layout) {
        case 'hero':
            return <Hero key={section.id} {...section} />;
        case 'split':
            return <Split key={section.id} {...section} />;
        case 'card':
            return <TextCard key={section.id} {...section} />;
        case 'quote':
            return <Quote key={section.id} {...section} />;
        case 'photo':
            return <Photo key={section.id} {...section} />;
    }
};

export const AboutSections = ({ sections }: { sections: AboutSection[] }) => (
    <div>{sections.map(renderSection)}</div>
);
