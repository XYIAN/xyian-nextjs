// Asks the portal's addresses on a site that is running on this machine, and fails loudly when one
// answers otherwise than the plan says. Run by scripts/portal-addresses.sh, which builds and starts
// the site three ways. Usage: node scripts/check-portal-addresses.mjs <port> <absent|unset|on>
//
// Everything sent is made up. No database is involved: nothing here gets past the tag.
import http from 'node:http';

const [port, mode] = process.argv.slice(2);
const here = `localhost:${port}`;

const ask = (path, { method = 'GET', host = here, origin, type = 'application/json', body } = {}) =>
    new Promise((resolve, reject) => {
        const headers = { host };
        if (origin) headers.origin = origin;
        if (body !== undefined) Object.assign(headers, { 'content-type': type, 'content-length': Buffer.byteLength(body) });
        const request = http.request({ host: '127.0.0.1', port, path: `/api/portal/${path}`, method, headers }, (reply) => {
            let text = '';
            reply.on('data', (chunk) => (text += chunk));
            reply.on('end', () => resolve({ status: reply.statusCode, text, headers: reply.headers }));
        });
        request.on('error', reject);
        request.end(body);
    });

const code = JSON.stringify({ code: 'ABCD-EFGH-JKMN-PQRS-TVWX-YZ01-2345' });
const answer = JSON.stringify({ form: '00000000-0000-4000-8000-000000000000', question: 'name', seen: 0, value: 'Example Bakery' });
const every = [
    ['GET session', 'session', {}],
    ['POST session', 'session', { method: 'POST', origin: `http://${here}`, body: code }],
    ['DELETE session', 'session', { method: 'DELETE', origin: `http://${here}` }],
    ['GET mine', 'mine', {}],
    ['POST answers', 'answers', { method: 'POST', origin: `http://${here}`, body: answer }],
];

const wrong = [];
const expect = async (what, path, asked, status, text) => {
    const reply = await ask(path, asked);
    const noStore = reply.headers['cache-control'] === 'no-store';
    if (reply.status !== status || (text !== undefined && reply.text !== text) || !noStore) {
        wrong.push(`${what}: expected ${status}${text === undefined ? '' : ` ${text}`} and no-store, got ${reply.status} ${reply.text.slice(0, 120)} (${reply.headers['cache-control']})`);
    }
    return reply;
};

if (mode === 'absent') {
    // A build without the switches: the addresses are not there, whatever is set when it runs.
    for (const [what, path, asked] of every) await expect(what, path, asked, 404, '{"error":"not found"}');
} else if (mode === 'unset') {
    // The switches are in the build and the server's settings are missing.
    for (const [what, path, asked] of every) await expect(what, path, asked, 503, '{"error":"unavailable"}');
} else if (mode === 'on') {
    await expect('GET session, nobody', 'session', {}, 200, '{"signedIn":null}');
    for (const host of ['xyian.com', '6990aa11bb22cc33dd44ee55--xyian.netlify.app']) {
        for (const [what, path, asked] of every) await expect(`${what} on ${host}`, path, { ...asked, host }, 404);
    }
    await expect('POST session, a code nobody made', 'session', every[1][2], 401, '{"error":"refused"}');
    await expect('POST session from nowhere', 'session', { method: 'POST', body: code }, 403);
    await expect('POST session from another site', 'session', { method: 'POST', origin: 'https://evil.example', body: code }, 403);
    await expect('POST session as a form', 'session', { method: 'POST', origin: `http://${here}`, type: 'text/plain', body: code }, 415);
    await expect('POST session, too long', 'session', { method: 'POST', origin: `http://${here}`, body: JSON.stringify({ code: 'x'.repeat(50_000) }) }, 413);
    const out = await expect('DELETE session', 'session', every[2][2], 200, '{"ok":true,"ended":false}');
    const cleared = String(out.headers['set-cookie']);
    if (cleared !== 'xyian-portal-local=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax') wrong.push(`DELETE session set the cookie to: ${cleared}`);
    await expect('GET mine, nobody', 'mine', {}, 401);
    await expect('POST answers, nobody', 'answers', every[4][2], 401);
    // A method no address has is Next's to refuse; it must not reach anything.
    const put = await ask('session', { method: 'PUT', origin: `http://${here}`, body: code });
    if (put.status !== 405) wrong.push(`PUT session: expected 405, got ${put.status}`);
} else {
    wrong.push(`unknown mode: ${mode}`);
}

if (wrong.length) {
    console.error(`portal addresses (${mode}): ${wrong.length} wrong\n- ${wrong.join('\n- ')}`);
    process.exit(1);
}
console.log(`portal addresses (${mode}): as planned`);
