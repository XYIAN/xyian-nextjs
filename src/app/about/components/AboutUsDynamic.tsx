import React from 'react';
import { Card } from 'primereact/card';
import { AboutUsModel } from '@/types';
import Image from 'next/image';
import Link from 'next/link';

interface AboutUsProps {
    data: AboutUsModel[];
}

export const AboutUsDynamic: React.FC<AboutUsProps> = ({ data }) => {
    const getComponentByIndex = (item: AboutUsModel, index: number) => {
        const components = [
            <HeroSection key={item.id} data={item} />,
            <SplitSection
                key={item.id}
                data={item}
                reverse={index % 2 !== 0}
            />,
            <ListCard key={item.id} data={item} />,
            <QuoteSection key={item.id} data={item} />,
            <ImageTextOverlay key={item.id} data={item} />,
        ];

        // Ensure no consecutive reuse of the same component
        return components[index % components.length];
    };

    return (
        <div>
            {data.map((item, index) => getComponentByIndex(item, index))}
        </div>
    );
};

// HeroSection for prominent display
const HeroSection: React.FC<{ data: AboutUsModel }> = ({ data }) => {
    return (
        <div
            className='about-hero text-center py-8 px-6'
        >
            <Image
                width={150}
                height={150}
                src={data.imageSrc}
                alt=''
                className='about-hero__image mb-4'
            />
            {data.title.length > 1 && (
                <h1 className='text-4xl font-bold mb-4'>{data.title}</h1>
            )}
            <p className='text-lg leading-relaxed'>{data.text}</p>
            {data.id === 1 && (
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
};

// SplitSection for alternating layouts
const SplitSection: React.FC<{
    data: AboutUsModel;
    reverse?: boolean;
}> = ({ data, reverse }) => {
    return (
        <div
            className={`about-split flex align-items-center py-6 px-4 md:flex-row flex-column gap-2 md:gap-6 ${
                reverse ? 'md:flex-row-reverse' : ''
            }`}
        >
            <div className='flex-1'>
                <Image
                    width={150}
                    height={350}
                    src={data.imageSrc}
                    alt=''
                    className='about-split__image w-full'
                />
            </div>
            <div className='flex-1'>
                <p className='text-lg leading-relaxed text-center lg:text-left'>
                    {data.text}
                </p>
            </div>
        </div>
    );
};

// ListCard for card-like display
const ListCard: React.FC<{ data: AboutUsModel }> = ({ data }) => {
    return (
        <div className='py-3 px-3'>
            <Card className='about-card text-center'>
                <i
                    aria-hidden='true'
                    className='about-card__icon pi pi-star text-4xl mb-4'
                />
                <p className='text-lg leading-relaxed'>{data.text}</p>
            </Card>
        </div>
    );
};

// QuoteSection for highlighting quotes or mission statements
const QuoteSection: React.FC<{ data: AboutUsModel }> = ({ data }) => {
    return (
        <div
            className='about-quote text-center py-8 px-6'
        >
            <h2>{data.title}</h2>
            <p className='text-2xl leading-relaxed'>{data.text}</p>
        </div>
    );
};

// ImageTextOverlay for modern overlay styles
const ImageTextOverlay: React.FC<{ data: AboutUsModel }> = ({
    data,
}) => {
    return (
        <div
            className='about-photo relative w-full'
            style={{ backgroundImage: `url(${data.imageSrc})` }}
        >
            <div
                className='about-photo__overlay absolute top-0 left-0 w-full h-full flex align-items-center justify-content-center text-white text-center px-6'
            >
                <p className='text-lg leading-relaxed'>{data.text}</p>
            </div>
        </div>
    );
};

export default AboutUsDynamic;
