import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { loginLimiter } from '../src/middleware/rateLimiter.js';

const start = () => new Promise((resolve) => {
    const app = express();
    app.set('trust proxy', 1);
    app.post('/login', loginLimiter, (req, res) => res.sendStatus(req.headers['x-ok'] ? 200 : 401));
    const srv = app.listen(0, () => resolve(srv));
});

test('login : 429 après 10 échecs, par IP, et les succès ne comptent pas', async () => {
    const srv = await start();
    const url = `http://localhost:${srv.address().port}/login`;
    try {
        for (let i = 0; i < 20; i++) {
            assert.equal((await fetch(url, { method: 'POST', headers: { 'x-ok': '1' } })).status, 200);
        }
        const statuses = [];
        for (let i = 0; i < 12; i++) statuses.push((await fetch(url, { method: 'POST' })).status);
        assert.deepEqual(statuses, [...Array(10).fill(401), 429, 429]);

        const blocked = await fetch(url, { method: 'POST' });
        assert.equal(typeof (await blocked.json()).error, 'string');

        const other = await fetch(url, { method: 'POST', headers: { 'x-forwarded-for': '1.2.3.4' } });
        assert.equal(other.status, 401);
    } finally {
        srv.close();
    }
});
