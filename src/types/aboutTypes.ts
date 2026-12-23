interface Section {
    id: number;
    text: string;
}

export interface HeroSection extends Section {
    layout: 'hero';
    title: string;
    imageSrc: string;
    linkToTeam?: boolean;
}

export interface SplitSection extends Section {
    layout: 'split';
    imageSrc: string;
    /** On wide screens. The image is on the left otherwise. */
    imageOnRight?: boolean;
}

export interface CardSection extends Section {
    layout: 'card';
}

export interface QuoteSection extends Section {
    layout: 'quote';
    title: string;
}

/** Text over a full-width photo. */
export interface PhotoSection extends Section {
    layout: 'photo';
    imageSrc: string;
}

export type AboutSection = HeroSection | SplitSection | CardSection | QuoteSection | PhotoSection;
