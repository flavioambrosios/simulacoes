const test = require('node:test');
const assert = require('node:assert/strict');
const physics = require('./optica-modelos.js');

function near(actual, expected, tolerance = 1e-9) {
    assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
}

test('Lentes: Snell é satisfeita na entrada e na saída das duas faces', () => {
    for (const diverging of [false, true]) {
        for (const index of [1.1, 1.5, 1.8]) {
            for (const height of [0, 10, 25]) {
                const state = physics.lensRay(diverging, index, height);
                assert.ok(state.exit && state.outgoing);
                const sin = degrees => Math.sin(degrees * Math.PI / 180);
                near(sin(state.entryIncident), index * sin(state.entryRefracted), 1e-7);
                near(index * sin(state.exitIncident), sin(state.exitRefracted), 1e-7);
                if (height) assert.ok(diverging ? state.outgoing.y > 0 : state.outgoing.y < 0);
                else near(state.outgoing.y, 0);
            }
        }
    }
    assert.equal(physics.lensRay(true, 1.8, 40).exit, null);
});

test('Película: separação ao longo da superfície permite recuperar a espessura exceto na normal', () => {
    for (const angle of [1, 20, 45, 70]) {
        const distance = physics.filmDisplacement(200, angle);
        near(physics.thicknessFromDisplacement(distance, angle), 200);
    }
    assert.equal(physics.filmDisplacement(200, 0), 0);
    assert.throws(() => physics.thicknessFromDisplacement(1, 0), RangeError);
});

test('Fermat: todos os caminhos entre focos da elipse têm mesmo comprimento', () => {
    for (let i = 0; i <= 100; i++) near(physics.ellipsePath(120, 70, i / 100).length, 240);
    for (const fraction of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const p = physics.ellipsePath(120, 70, fraction).point;
        const incomingLength = Math.hypot(p.x + 70, p.y);
        const outgoingLength = Math.hypot(70 - p.x, p.y);
        const incoming = { x: (p.x + 70) / incomingLength, y: p.y / incomingLength };
        const outgoing = { x: (70 - p.x) / outgoingLength, y: -p.y / outgoingLength };
        const normal = { x: p.x / (120 * 120), y: p.y / (120 * 120 - 70 * 70) };
        near((incoming.x - outgoing.x) * -normal.y + (incoming.y - outgoing.y) * normal.x, 0);
    }
    assert.notEqual(physics.ellipsePath(120, 70, 0.3, 20).length, physics.ellipsePath(120, 70, 0.7, 20).length);
});

test('Snell: normal, desvio, reflexão total e incidência crítica', () => {
    near(physics.snell(1, 1.5, 0).refracted, 0);
    near(physics.snell(1, 1.5, 30).refracted, 19.47122063449069);
    assert.equal(physics.snell(1.5, 1, 50).refracted, null);
    near(physics.snell(1.5, 1, Math.asin(1 / 1.5) * 180 / Math.PI).refracted, 90);
});

test('Gauss: lentes e espelhos convergentes/divergentes, imagem virtual e infinito', () => {
    assert.deepEqual(physics.image(20, 40), { distance: 40, magnification: -1, nature: 'real' });
    assert.deepEqual(physics.image(20, 10), { distance: -20, magnification: 2, nature: 'virtual' });
    near(physics.image(-20, 40).distance, -40 / 3);
    near(physics.image(-20, 40).magnification, 1 / 3);
    assert.equal(physics.image(20, 20).nature, 'infinity');
});

test('Película nula equivale à interface ar/água em todos os ângulos testados', () => {
    for (const incidence of [0, 30, 60, 75]) {
        const result = physics.film(1.45, 1.33, incidence, 0, 550);
        const c0 = Math.cos(incidence * Math.PI / 180);
        const c2 = Math.cos(result.waterAngle * Math.PI / 180);
        near(result.reflectance, ((c0 - 1.33 * c2) / (c0 + 1.33 * c2)) ** 2);
    }
});

test('Camada de quarto de onda com índice casado suprime reflexão em incidência normal', () => {
    const oil = Math.sqrt(1.33);
    near(physics.film(oil, 1.33, 0, 550 / (4 * oil), 550).reflectance, 0);
});

test('Inversão de fase e cálculo inverso produzem extremos corretos para as duas ordens de índices', () => {
    for (const oil of [1.2, 1.45, 2]) {
        for (const incidence of [0, 35, 75]) {
            for (const order of [0, 1, 4, 10]) {
                for (const fringe of ['maximum', 'minimum']) {
                    const d = physics.thicknessForFringe(oil, 1.33, incidence, 550, order, fringe);
                    const center = physics.film(oil, 1.33, incidence, d, 550).reflectance;
                    for (const nearby of [Math.max(0, d - 2), d + 2]) {
                        const neighbor = physics.film(oil, 1.33, incidence, nearby, 550).reflectance;
                        assert.ok(fringe === 'maximum' ? center >= neighbor - 1e-12 : center <= neighbor + 1e-12);
                    }
                }
            }
        }
    }
    near(physics.thicknessForFringe(1.5, 1.33, 0, 600, 0, 'maximum'), 100);
    near(physics.thicknessForFringe(1.2, 1.33, 0, 600, 0, 'minimum'), 125);
});

test('Refletância permanece física e muda com espessura, cor, ângulo e índices', () => {
    const values = new Set();
    for (const oil of [1.1, 1.33, 1.5, 2]) {
        for (const water of [1.1, 1.33, 1.7]) {
            for (const angle of [0, 45, 75]) {
                for (const wavelength of [380, 550, 750]) {
                    for (const thickness of [0, 100, 500, 3000, 10000]) {
                        const result = physics.film(oil, water, angle, thickness, wavelength);
                        assert.ok(Number.isFinite(result.reflectance));
                        assert.ok(result.reflectance >= 0 && result.reflectance <= 1);
                        values.add(result.reflectance.toFixed(7));
                    }
                }
            }
        }
    }
    assert.ok(values.size > 200);
});

test('Volume/área usa µL, cm² e retorna nm; entradas inválidas são rejeitadas', () => {
    near(physics.thicknessFromVolume(1, 100), 100);
    near(physics.thicknessFromVolume(20, 10), 20000);
    assert.throws(() => physics.thicknessFromVolume(0, 100), RangeError);
    assert.throws(() => physics.thicknessFromVolume(1, 0), RangeError);
    assert.throws(() => physics.film(1.5, 1.33, 0, -1, 550), RangeError);
    assert.throws(() => physics.snell(1, 1.5, 90), RangeError);
    assert.throws(() => physics.image(0, 10), RangeError);
    assert.throws(() => physics.thicknessForFringe(1.33, 1.33, 0, 550, 0, 'maximum'), /Sem reflexão/);
    assert.throws(() => physics.thicknessForFringe(1.5, 1.33, 0, 550, -1, 'maximum'), RangeError);
});
