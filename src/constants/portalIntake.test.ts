// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createBrowserStore } from '@/lib/portalStore';
import { PORTAL_INTAKE, PORTAL_INTAKES, portalIntake } from './portalIntake';
import { VISION_INTERVIEW } from './portalVision';

const ICONS = readFileSync('node_modules/primeicons/primeicons.css', 'utf8');
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const distinct = (ids: string[]) => new Set(ids).size === ids.length;

describe('which set a build asks', () => {
    it('is the generic five when nothing is named', () => {
        expect(portalIntake()).toBe(PORTAL_INTAKE);
        expect(portalIntake('')).toBe(PORTAL_INTAKE);
        expect(portalIntake('website')).toBe(PORTAL_INTAKE);
    });

    it('is the vision interview when it is named', () => {
        expect(portalIntake('vision')).toBe(VISION_INTERVIEW);
    });

    it('fails, naming the sets there are, when the name is no set', () => {
        for (const name of ['Vision', 'visoin', 'vision ', 'on', 'constructor', 'toString', '__proto__']) {
            expect(() => portalIntake(name), name).toThrow(/no question set is called.*website.*vision/is);
        }
    });

    it('knows each set by its own name', () => {
        for (const [name, set] of Object.entries(PORTAL_INTAKES)) expect(set.id).toBe(name);
    });
});

describe.each(Object.values(PORTAL_INTAKES))('the set "$id"', (set) => {
    it('has a title, and ids that are plain and its own', () => {
        expect(set.title.length).toBeGreaterThan(0);
        expect(set.id).toMatch(ID);
        for (const { id } of set.questions) expect(id).toMatch(ID);
        expect(distinct(set.questions.map(({ id }) => id))).toBe(true);
    });

    it('asks in words of a sensible length, with an icon that exists on every choice', () => {
        for (const question of set.questions) {
            expect(question.prompt.length, question.id).toBeGreaterThan(0);
            expect(question.prompt.length, question.id).toBeLessThanOrEqual(300);
            if (question.kind === 'text') {
                expect(question.limit, question.id).toBeGreaterThanOrEqual(1);
                expect(question.limit, question.id).toBeLessThanOrEqual(4000);
                expect((question.hint ?? '').length, question.id).toBeLessThanOrEqual(300);
                continue;
            }
            expect(question.choices.length, question.id).toBeGreaterThanOrEqual(2);
            expect(question.choices.length, question.id).toBeLessThanOrEqual(12);
            expect(distinct(question.choices.map(({ id }) => id)), question.id).toBe(true);
            for (const choice of question.choices) {
                expect(choice.id, question.id).toMatch(ID);
                expect(choice.label.length, choice.id).toBeGreaterThan(0);
                expect(choice.hint.length, choice.id).toBeGreaterThan(0);
                expect(ICONS, `${question.id}: ${choice.icon}`).toContain(`.${choice.icon}:before`);
            }
        }
    });
});

describe('the vision interview', () => {
    it('has 10 to 15 questions, as the owner asked', () => {
        expect(VISION_INTERVIEW.questions.length).toBeGreaterThanOrEqual(10);
        expect(VISION_INTERVIEW.questions.length).toBeLessThanOrEqual(15);
    });

    it('gives every typed answer room for a few lines', () => {
        for (const question of VISION_INTERVIEW.questions) {
            if (question.kind === 'text') expect([question.id, question.long, question.limit >= 800]).toEqual([question.id, true, true]);
        }
    });

    it('asks in its last question for what "Something else" meant, wherever that is a choice', () => {
        const others = VISION_INTERVIEW.questions.filter((question) => question.kind !== 'text' && question.choices.some(({ label }) => label === 'Something else'));
        expect(others.length).toBeGreaterThan(0);
        for (const question of others) {
            if (question.kind === 'text') continue;
            expect(question.choices.at(-1)?.label, question.id).toBe('Something else');
            expect(question.choices.at(-1)?.hint, question.id).toMatch(/last question/);
        }
        const last = VISION_INTERVIEW.questions.at(-1)!;
        expect(last.kind === 'text' && last.hint).toMatch(/Something else/);
    });
});

describe('answers of two sets in one browser', () => {
    it('are kept apart: one set neither shows nor removes what was answered under the other', async () => {
        const items: Record<string, string> = {};
        const keep = {
            getItem: (key: string) => items[key] ?? null,
            setItem: (key: string, value: string) => {
                items[key] = value;
            },
            removeItem: (key: string) => {
                delete items[key];
            },
        };
        const [generic, vision] = [createBrowserStore(PORTAL_INTAKE, keep), createBrowserStore(VISION_INTERVIEW, keep)];
        await generic.save(PORTAL_INTAKE.questions[0].id, 'Example Bakery');
        await vision.save(VISION_INTERVIEW.questions[0].id, 'A full shop on a Saturday.');
        expect(Object.keys((await generic.load()).answers)).toEqual([PORTAL_INTAKE.questions[0].id]);
        expect(Object.keys((await vision.load()).answers)).toEqual([VISION_INTERVIEW.questions[0].id]);
        await vision.clear();
        expect(Object.keys((await generic.load()).answers)).toHaveLength(1);
        expect(Object.keys(items)).toHaveLength(1);
    });
});
