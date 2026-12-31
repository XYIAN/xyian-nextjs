import type { Intake } from './portalIntake';

/**
 * The vision interview: what a client wants a site to be, how it should look and feel, and how
 * customers should use it, asked before anybody shows them anything (the owner, 2026-12-31). It fits any
 * client and holds nothing about one of them, which is why it may live in this public repo.
 *
 * The owner read the 15 questions on 2026-12-31 and chose them as they are. Ids stay as they are once
 * anybody has answered: answers are kept by question id. "Something else" has no room to type yet, so the
 * last question asks for it.
 */
export const VISION_INTERVIEW: Intake = {
    id: 'vision',
    title: 'Your vision',
    questions: [
        {
            id: 'good-day',
            kind: 'text',
            prompt: 'Picture your business three years from now. What does a really good day look like?',
            hint: 'Who is there, what are you doing, what has changed?',
            limit: 1000,
            long: true,
        },
        {
            id: 'known-for',
            kind: 'text',
            prompt: 'What do you want people to know you for?',
            hint: 'What you would love to overhear someone say about you.',
            limit: 1000,
            long: true,
        },
        {
            id: 'people',
            kind: 'text',
            prompt: 'Who do you most want to reach?',
            hint: 'Describe one person, real or imagined, you would be glad to hear from.',
            limit: 1000,
            long: true,
        },
        {
            id: 'purpose',
            kind: 'text',
            prompt: 'If your website could do only one job for you, what would it be?',
            hint: 'There is no wrong answer. Say it the way you would tell a friend.',
            limit: 1000,
            long: true,
        },
        {
            id: 'feeling',
            kind: 'text',
            prompt: 'How should somebody feel in the first few seconds on your site?',
            hint: 'A mood, a memory or a place is fine.',
            limit: 1000,
            long: true,
        },
        {
            id: 'look',
            kind: 'text',
            prompt: 'How do you picture it? Describe the look in your own words.',
            hint: 'Colors, shapes, pictures, or just three words. Whatever comes to mind first.',
            limit: 1000,
            long: true,
        },
        {
            id: 'love',
            kind: 'text',
            prompt: 'What do you love the look of, and why?',
            hint: 'A website, a shop, a room, a magazine, a piece of clothing. It does not have to be from your line of work. Links are welcome.',
            limit: 1000,
            long: true,
        },
        {
            id: 'never',
            kind: 'text',
            prompt: 'What should your site never look or feel like?',
            hint: 'Something you have seen and did not like helps a lot.',
            limit: 1000,
            long: true,
        },
        {
            id: 'energy',
            prompt: 'How much should be happening on the page?',
            choices: [
                { id: 'still', label: 'Very little', hint: 'Things stay where they are', icon: 'pi-stop-circle' },
                { id: 'gentle', label: 'A little', hint: 'Small movements here and there', icon: 'pi-play-circle' },
                { id: 'lively', label: 'A lot', hint: 'Things move and respond', icon: 'pi-bolt' },
                { id: 'unsure', label: 'Not sure yet', hint: 'Show me examples later', icon: 'pi-question-circle' },
                { id: 'else', label: 'Something else', hint: 'Say what in the last question', icon: 'pi-pencil' },
            ],
        },
        {
            id: 'action',
            prompt: 'What do you most want a visitor to do?',
            choices: [
                { id: 'book', label: 'Book a time', hint: 'They pick a time by themselves', icon: 'pi-calendar' },
                { id: 'call', label: 'Call or text', hint: 'They talk to you directly', icon: 'pi-phone' },
                { id: 'write', label: 'Send a request', hint: 'They write, and you answer', icon: 'pi-envelope' },
                { id: 'see', label: 'Look at your work', hint: 'They see what you can do', icon: 'pi-images' },
                { id: 'find', label: 'Find you', hint: 'They learn where you are and when', icon: 'pi-map-marker' },
                { id: 'buy', label: 'Buy something', hint: 'They order or pay on the site', icon: 'pi-shopping-bag' },
                { id: 'else', label: 'Something else', hint: 'Say what in the last question', icon: 'pi-pencil' },
            ],
        },
        {
            id: 'journey',
            kind: 'text',
            prompt: 'A new customer has just found your site. What should happen next, step by step?',
            hint: 'Start with the first thing they see, and end wherever you think it ends.',
            limit: 1000,
            long: true,
        },
        {
            id: 'questions',
            kind: 'text',
            prompt: 'What do people ask or worry about before their first visit?',
            hint: 'The things you explain again and again.',
            limit: 1000,
            long: true,
        },
        {
            id: 'upkeep',
            prompt: 'How would you like changes to your site to happen?',
            choices: [
                { id: 'self', label: 'I change it myself', hint: 'With simple steps to follow', icon: 'pi-user-edit' },
                { id: 'assistant', label: 'I ask an AI assistant', hint: 'I say it, and it prepares the change', icon: 'pi-sparkles' },
                { id: 'message', label: 'I send someone a message', hint: 'Somebody else makes the change', icon: 'pi-send' },
                { id: 'rarely', label: 'It hardly ever changes', hint: 'Set it up once and leave it', icon: 'pi-lock' },
                { id: 'else', label: 'Something else', hint: 'Say what in the last question', icon: 'pi-pencil' },
            ],
        },
        {
            id: 'own-changes',
            kind: 'text',
            prompt: 'What would you want to change or add most often, once it is there?',
            hint: 'And about how often: every day, every month, once a year?',
            limit: 1000,
            long: true,
        },
        {
            id: 'anything',
            kind: 'text',
            prompt: 'What have we not asked that we should know?',
            hint: 'A dream, a worry, an idea that sounds too big. If you picked "Something else" above, say here what you meant.',
            limit: 2000,
            long: true,
        },
    ],
};
