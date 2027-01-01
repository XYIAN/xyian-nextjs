// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PORTAL_INTAKES } from '@/constants/portalIntake';
import { formQuestions } from './sql';

describe('the question sets in this repo', () => {
    // So that a set asked in the browser today can be sent as a company's form later, unchanged.
    it.each(Object.values(PORTAL_INTAKES))('"$id" passes the check a form passes on the server', (set) => {
        expect(formQuestions(set.questions)).toEqual(set.questions);
    });
});
