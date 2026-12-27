import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

// Facebook/Messenger can open og:url instead of the link that was shared.
test('shared links are not redirected to the old domain', () => {
    assert.doesNotMatch(html, /yamiannephilim\.com|hkoten\.com/i);
    assert.doesNotMatch(html, /http-equiv=["']?refresh/i);
});

test('link preview metadata is present', () => {
    for (const property of ['og:title', 'og:description', 'og:image']) {
        assert.match(html, new RegExp(`<meta property="${property}" content="[^"]+"`));
    }
});
