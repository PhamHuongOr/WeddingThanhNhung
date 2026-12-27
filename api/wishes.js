import { createHash } from 'node:crypto';
import { isIP } from 'node:net';

const payloadLimit = 8192;
const recentLimit = 200;

function json(body, status = 200, headers = {}) {
    return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function supabase(path, body) {
    const url = process.env.SUPABASE_URL;
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!url || !secret?.startsWith('sb_secret_')) {
        console.error('Guestbook: missing SUPABASE_URL or missing/invalid SUPABASE_SECRET_KEY');
        throw new Error('Missing guestbook storage configuration');
    }
    let endpoint;
    try {
        endpoint = new URL(`/rest/v1/${path}`, url);
        if (endpoint.protocol !== 'https:') throw new Error('HTTPS required');
    } catch {
        console.error('Guestbook: SUPABASE_URL must be a valid HTTPS Project URL');
        throw new Error('Invalid guestbook storage URL');
    }
    const response = await fetch(endpoint, {
        method: body ? 'POST' : 'GET',
        headers: { apikey: secret, ...(body && { 'Content-Type': 'application/json' }) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
    }).catch(() => {
        console.error('Guestbook: Supabase request failed or timed out');
        throw new Error('Guestbook storage unavailable');
    });
    if (!response.ok) {
        const details = await response.json().catch(() => null);
        const code = typeof details?.code === 'string' && /^(?:PGRST\d{3}|[0-9A-Z]{5})$/.test(details.code)
            ? details.code : 'unavailable';
        console.error(`Guestbook: Supabase returned HTTP ${response.status} (code ${code})`);
        throw new Error('Guestbook storage unavailable');
    }
    return response.json();
}

function publicWish(wish) {
    if (typeof wish?.id !== 'string' || typeof wish.name !== 'string' ||
        typeof wish.message !== 'string' || !Number.isFinite(Date.parse(wish.createdAt))) return null;
    const { id, name, message, createdAt } = wish;
    return { id, name, message, createdAt };
}

async function readSubmission(request) {
    const reader = request.body?.getReader();
    if (!reader) return null;
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let length = 0;
    let text = '';
    try {
        for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            length += value.byteLength;
            if (length > payloadLimit) {
                await reader.cancel();
                return null;
            }
            text += decoder.decode(value, { stream: true });
        }
        const data = JSON.parse(text + decoder.decode());
        const name = typeof data?.name === 'string' ? data.name.trim() : '';
        const message = typeof data?.message === 'string' ? data.message.trim() : '';
        const id = typeof data?.id === 'string' ? data.id : '';
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) ||
            !name || name.length > 80 || !message || message.length > 1000 ||
            /[\u0000\uD800-\uDFFF]/u.test(name) || /[\u0000\uD800-\uDFFF]/u.test(message)) return null;
        return { id, name, message };
    } catch {
        return null;
    } finally {
        reader.releaseLock();
    }
}

export default {
    async fetch(request) {
        try {
            if (request.method === 'GET') {
                const records = await supabase(`wishes?select=id,name,message,createdAt:created_at&order=created_at.desc,id.desc&limit=${recentLimit}`);
                return json({ wishes: records.map(publicWish).filter(Boolean) });
            }
            if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET, POST' });
            if (request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'forbidden' }, 403);
            if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
                return json({ error: 'unsupported_media_type' }, 415);
            }
            const submission = await readSubmission(request);
            if (!submission) return json({ error: 'invalid_wish' }, 400);

            const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim();
            const senderKey = isIP(ip || '') ? createHash('sha256').update(ip).digest('hex') : 'unknown';
            const saved = await supabase('rpc/save_wedding_wish', {
                p_id: submission.id, p_name: submission.name, p_message: submission.message, p_sender_key: senderKey,
            });
            if (saved?.rate_limited === true) return json({ error: 'rate_limited' }, 429, { 'Retry-After': '600' });
            if (saved?.conflict === true) return json({ error: 'submission_conflict' }, 409);
            const wish = publicWish(saved);
            if (wish?.id !== submission.id) throw new Error('Guestbook write not confirmed');
            return json({ wish }, 201);
        } catch {
            return json({ error: 'storage_unavailable' }, 503);
        }
    },
};
