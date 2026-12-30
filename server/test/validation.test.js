import test from 'node:test';
import assert from 'node:assert/strict';
import { transactionSchema, registerSchema, loginSchema, groupSchema } from '../src/validators/schemas.js';
import { validate } from '../src/middleware/validate.js';

test('transaction : accepte le payload du formulaire client', () => {
    const r = transactionSchema.safeParse({
        amount: 12.5, type: 'DEPENSE', description: ' café ', categoryId: 3,
        date: '2026-01-05T00:00:00.000Z', groupId: null, projectId: null,
    });
    assert.equal(r.success, true);
    assert.equal(r.data.description, 'café');
    assert.equal(r.data.categoryId, 3);
    assert.equal(r.data.groupId, null);
    assert.ok(r.data.date instanceof Date);
});

test('transaction : accepte chaînes vides et NaN pour les ids optionnels', () => {
    const r = transactionSchema.safeParse({
        amount: '9', type: 'GAIN', description: 'x', categoryId: null, groupId: '', projectId: NaN,
    });
    assert.equal(r.success, true);
    assert.equal(r.data.categoryId, null);
    assert.equal(r.data.groupId, null);
    assert.equal(r.data.projectId, null);
});

test('transaction : refuse montant négatif, type inconnu, description vide', () => {
    for (const bad of [
        { amount: -1, type: 'GAIN', description: 'x' },
        { amount: 5, type: 'AUTRE', description: 'x' },
        { amount: 5, type: 'GAIN', description: '   ' },
        { amount: 'abc', type: 'GAIN', description: 'x' },
    ]) {
        assert.equal(transactionSchema.safeParse(bad).success, false, JSON.stringify(bad));
    }
});

test('transaction : ignore les champs inconnus (userId ne peut pas être forcé)', () => {
    const r = transactionSchema.safeParse({ amount: 1, type: 'GAIN', description: 'x', userId: 99 });
    assert.equal(r.success, true);
    assert.equal('userId' in r.data, false);
});

test('register : mot de passe trop court ou absent, nom trop court', () => {
    assert.equal(registerSchema.safeParse({ name: 'lucas', password: 'court' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'lucas' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'lu', password: '12345678' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'lucas', password: '12345678' }).success, true);
});

test('login / groupe', () => {
    assert.equal(loginSchema.safeParse({ name: 'a' }).success, false);
    assert.equal(loginSchema.safeParse({ name: 'a', password: 'b' }).success, true);
    assert.equal(groupSchema.safeParse({ name: '  ' }).success, false);
});

test('middleware validate : 400 avec error lisible, ou next() avec body nettoyé', () => {
    const mw = validate(groupSchema);

    let status, body;
    const res = { status(s) { status = s; return this; }, json(b) { body = b; } };
    mw({ body: {} }, res, () => assert.fail('next ne doit pas être appelé'));
    assert.equal(status, 400);
    assert.equal(typeof body.error, 'string');
    assert.ok(Array.isArray(body.details));

    const req = { body: { name: ' Vacances ', extra: 1 } };
    let called = false;
    mw(req, res, () => { called = true; });
    assert.equal(called, true);
    assert.deepEqual(req.body, { name: 'Vacances' });
});
