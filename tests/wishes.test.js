import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import guestbook from '../api/wishes.js';

const url = 'https://wedding.example/api/wishes';
const post = (body, headers = {}) => new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-vercel-forwarded-for': '192.0.2.1', ...headers },
    body,
});

test('shared guestbook API', async t => {
    const mockURL = 'https://guestbook.supabase.co';
    const token = 'sb_secret_test';
    const oldURL = process.env.SUPABASE_URL;
    const oldToken = process.env.SUPABASE_SECRET_KEY;
    t.after(() => {
        if (oldURL === undefined) delete process.env.SUPABASE_URL;
        else process.env.SUPABASE_URL = oldURL;
        if (oldToken === undefined) delete process.env.SUPABASE_SECRET_KEY;
        else process.env.SUPABASE_SECRET_KEY = oldToken;
    });
    process.env.SUPABASE_URL = mockURL;
    process.env.SUPABASE_SECRET_KEY = token;
    const records = [];
    let attempts = 0;
    let failing = false;
    let loseAcknowledgement = false;
    const submissions = new Map();
    const errors = t.mock.method(console, 'error', () => {});
    t.mock.method(globalThis, 'fetch', async (endpoint, options) => {
        assert.equal(endpoint.origin, mockURL);
        assert.equal(options.headers.apikey, token);
        assert.equal(options.headers.Authorization, undefined);
        if (failing) return Response.json({ error: 'unavailable' }, { status: 503 });
        if (options.method === 'POST') {
            assert.equal(endpoint.pathname, '/rest/v1/rpc/save_wedding_wish');
            const { p_id: id, p_name: name, p_message: message, p_sender_key: senderKey } = JSON.parse(options.body);
            assert.match(senderKey, /^[a-f0-9]{64}$/);
            const existing = submissions.get(id);
            if (existing) return Response.json(existing.name === name && existing.message === message ? existing : { conflict: true });
            if (++attempts > 10) return Response.json({ rate_limited: true });
            const wish = { id, name, message, createdAt: new Date().toISOString() };
            records.unshift(wish);
            submissions.set(id, wish);
            if (loseAcknowledgement) throw new Error('Connection lost after database write');
            return Response.json(wish);
        }
        assert.equal(options.method, 'GET');
        assert.equal(endpoint.pathname, '/rest/v1/wishes');
        assert.equal(endpoint.searchParams.get('select'), 'id,name,message,createdAt:created_at');
        assert.equal(endpoint.searchParams.get('order'), 'created_at.desc,id.desc');
        assert.equal(endpoint.searchParams.get('limit'), '200');
        return Response.json(records.slice(0, 200));
    });

    const send = (name, message, id = randomUUID()) => guestbook.fetch(post(JSON.stringify({ id, name, message })));
    const read = () => guestbook.fetch(new Request(url));
    const empty = await read();
    assert.deepEqual(await empty.json(), { wishes: [] });
    assert.equal(empty.headers.get('Cache-Control'), 'no-store');
    const first = await send('  Máy A ', '  Chúc mừng! 🥂 ');
    assert.equal(first.status, 201);
    const { wish } = await first.json();
    assert.equal(wish.name, 'Máy A');
    assert.equal(wish.message, 'Chúc mừng! 🥂');
    assert.equal(typeof wish.id, 'string');
    assert.ok(Number.isFinite(Date.parse(wish.createdAt)));
    assert.equal((await send('Máy B', 'Hạnh phúc nhé!')).status, 201);
    const { wishes } = await (await read()).json();
    assert.deepEqual(wishes.map(entry => entry.name), ['Máy B', 'Máy A']);
    assert.deepEqual(wishes[1], wish);

    assert.equal((await send('   ', 'Invalid')).status, 400);
    assert.equal((await send('A', 'x'.repeat(1001))).status, 400);
    assert.equal((await send('A\u0000', 'Invalid')).status, 400);
    assert.equal((await send('A', '\uD800')).status, 400);
    assert.equal((await guestbook.fetch(post('{invalid'))).status, 400);
    assert.equal((await guestbook.fetch(post(JSON.stringify({ unused: 'x'.repeat(8192) })))).status, 400);
    assert.equal((await guestbook.fetch(post('{}', { 'Content-Type': 'text/plain' }))).status, 415);
    assert.equal((await guestbook.fetch(post('{}', { 'Sec-Fetch-Site': 'cross-site' }))).status, 403);
    assert.equal((await guestbook.fetch(new Request(url, { method: 'DELETE' }))).status, 405);
    assert.equal(attempts, 2);

    attempts = 10;
    const limited = await send('Máy C', 'Không được lưu');
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get('Retry-After'), '600');
    assert.equal(records.length, 2);

    attempts = 2;
    const retryId = randomUUID();
    loseAcknowledgement = true;
    assert.equal((await send('Máy C', 'Gửi lại', retryId)).status, 503);
    loseAcknowledgement = false;
    assert.equal((await send('Máy C', 'Gửi lại', retryId)).status, 201);
    assert.equal(records.filter(record => record.id === retryId).length, 1);
    assert.equal(attempts, 3);
    assert.equal((await send('Máy C', 'Nội dung khác', retryId)).status, 409);
    records[0].sender_key = 'private';
    records.unshift({ id: 'malformed' });
    const latest = (await (await read()).json()).wishes;
    assert.equal(latest.length, 3);
    assert.equal(Object.hasOwn(latest[0], 'sender_key'), false);

    failing = true;
    assert.equal((await read()).status, 503);
    assert.equal((await send('Máy C', 'Thử lại')).status, 503);
    delete process.env.SUPABASE_SECRET_KEY;
    assert.equal((await read()).status, 503);
    assert.match(errors.mock.calls.at(-1).arguments[0], /missing\/invalid SUPABASE_SECRET_KEY/);
    process.env.SUPABASE_SECRET_KEY = token;
    await read();
    assert.match(errors.mock.calls.at(-1).arguments[0], /HTTP 503/);
    assert.ok(errors.mock.calls.every(call => !call.arguments[0].includes(token)));
});
