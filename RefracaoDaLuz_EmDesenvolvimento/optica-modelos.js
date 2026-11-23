(function (root) {
    'use strict';

    const radians = degrees => degrees * Math.PI / 180;
    const degrees = angle => angle * 180 / Math.PI;

    function positive(value, name) {
        if (!Number.isFinite(value) || value <= 0) {
            throw new RangeError(name + ' deve ser um número positivo.');
        }
    }

    function snell(n1, n2, incidence) {
        positive(n1, 'Índice inicial');
        positive(n2, 'Índice final');
        if (!Number.isFinite(incidence) || incidence < 0 || incidence >= 90) {
            throw new RangeError('O ângulo deve estar entre 0° e menos de 90°.');
        }
        const sine = n1 * Math.sin(radians(incidence)) / n2;
        const critical = n1 > n2 ? degrees(Math.asin(n2 / n1)) : null;
        return {
            refracted: sine > 1 + 1e-12 ? null : degrees(Math.asin(Math.min(1, sine))),
            critical,
            speed1: 299792458 / n1,
            speed2: 299792458 / n2
        };
    }

    function image(focal, distance) {
        positive(distance, 'Distância do objeto');
        if (!Number.isFinite(focal) || focal === 0) {
            throw new RangeError('A distância focal não pode ser nula.');
        }
        if (Math.abs(distance - focal) < 1e-9) {
            return { distance: null, magnification: null, nature: 'infinity' };
        }
        const q = focal * distance / (distance - focal);
        return { distance: q, magnification: -q / distance, nature: q > 0 ? 'real' : 'virtual' };
    }

    function filmInterfaces(oil, water, incidence) {
        positive(oil, 'Índice do óleo');
        positive(water, 'Índice da água');
        const inOil = snell(1, oil, incidence);
        const inWater = snell(1, water, incidence);
        if (inOil.refracted === null || inWater.refracted === null) {
            throw new RangeError('Este modelo de película requer propagação nos três meios.');
        }
        const c0 = Math.cos(radians(incidence));
        const c1 = Math.cos(radians(inOil.refracted));
        const c2 = Math.cos(radians(inWater.refracted));
        const r01 = (c0 - oil * c1) / (c0 + oil * c1);
        const r12 = (oil * c1 - water * c2) / (oil * c1 + water * c2);
        return { angle: inOil.refracted, waterAngle: inWater.refracted, cosine: c1, r01, r12 };
    }

    function film(oil, water, incidence, thickness, wavelength) {
        positive(wavelength, 'Comprimento de onda');
        if (!Number.isFinite(thickness) || thickness < 0) {
            throw new RangeError('A espessura deve ser não negativa.');
        }
        const interfaces = filmInterfaces(oil, water, incidence);
        const phase = 4 * Math.PI * oil * thickness * interfaces.cosine / wavelength;
        const { r01, r12 } = interfaces;
        const interference = 2 * r01 * r12 * Math.cos(phase);
        // Soma coerente das reflexões múltiplas (Airy), para polarização s.
        const reflectance = (r01 * r01 + r12 * r12 + interference)
            / (1 + (r01 * r12) ** 2 + interference);
        return {
            ...interfaces,
            phase,
            phaseDifference: phase + (r12 < 0 ? Math.PI : 0) - (r01 < 0 ? Math.PI : 0),
            reflectance: Math.min(1, Math.max(0, reflectance)),
            opticalPath: 2 * oil * thickness * interfaces.cosine
        };
    }

    function thicknessForFringe(oil, water, incidence, wavelength, order, fringe) {
        positive(wavelength, 'Comprimento de onda');
        if (!Number.isInteger(order) || order < 0 || !['maximum', 'minimum'].includes(fringe)) {
            throw new RangeError('Informe uma ordem inteira não negativa e um máximo ou mínimo.');
        }
        const { cosine, r01, r12 } = filmInterfaces(oil, water, incidence);
        if (Math.abs(r01 * r12) < 1e-12) {
            throw new RangeError('Sem reflexão em uma das interfaces, não há franjas para determinar a espessura.');
        }
        const oppositeSigns = r01 * r12 < 0;
        const halfOrder = fringe === 'maximum' ? oppositeSigns : !oppositeSigns;
        return (order + (halfOrder ? 0.5 : 0)) * wavelength / (2 * oil * cosine);
    }

    function thicknessFromVolume(volumeMicroliters, areaSquareCentimeters) {
        positive(volumeMicroliters, 'Volume');
        positive(areaSquareCentimeters, 'Área');
        return volumeMicroliters * 10000 / areaSquareCentimeters;
    }

    function filmDisplacement(thickness, angleInOil) {
        if (!Number.isFinite(thickness) || thickness < 0 || !Number.isFinite(angleInOil) || angleInOil < 0 || angleInOil >= 90) {
            throw new RangeError('Informe espessura não negativa e ângulo no óleo entre 0° e menos de 90°.');
        }
        return 2 * thickness * Math.tan(radians(angleInOil));
    }

    function thicknessFromDisplacement(displacement, angleInOil) {
        positive(displacement, 'Distância');
        if (!Number.isFinite(angleInOil) || angleInOil <= 0 || angleInOil >= 90) {
            throw new RangeError('O ângulo no óleo deve estar entre 0° e 90°, sem incluir os extremos.');
        }
        return displacement / (2 * Math.tan(radians(angleInOil)));
    }

    function refractVector(direction, normal, n1, n2) {
        const dot = direction.x * normal.x + direction.y * normal.y;
        const ratio = n1 / n2;
        const discriminant = 1 - ratio * ratio * (1 - dot * dot);
        if (discriminant < 0) return null;
        const normalPart = Math.sqrt(discriminant);
        return {
            x: ratio * (direction.x - dot * normal.x) + normalPart * normal.x,
            y: ratio * (direction.y - dot * normal.y) + normalPart * normal.y
        };
    }

    function lensRay(diverging, index, height) {
        positive(index, 'Índice da lente');
        if (index <= 1 || !Number.isFinite(height) || height < 0 || height > 40) {
            throw new RangeError('Use índice maior que 1 e altura entre 0 e 40.');
        }
        const radius = 130;
        const halfThickness = 15;
        const sign = diverging ? -1 : 1;
        const sag = radius - Math.sqrt(radius * radius - height * height);
        const entry = { x: -halfThickness + sign * sag, y: height };
        const normal1 = { x: Math.sqrt(radius * radius - height * height) / radius, y: -sign * height / radius };
        const incoming = { x: 1, y: 0 };
        const inside = refractVector(incoming, normal1, 1, index);
        const center = { x: halfThickness - sign * radius, y: 0 };
        const dx = entry.x - center.x;
        const dy = entry.y;
        const b = dx * inside.x + dy * inside.y;
        const disc = b * b - (dx * dx + dy * dy - radius * radius);
        const roots = disc < 0 ? [] : [-b - Math.sqrt(disc), -b + Math.sqrt(disc)];
        const exits = roots.filter(t => t > 1e-8).map(t => ({ x: entry.x + t * inside.x, y: entry.y + t * inside.y }))
            .filter(p => Math.abs(p.y) <= 45 && Math.abs(p.x - (halfThickness - sign * (radius - Math.sqrt(radius * radius - p.y * p.y)))) < 1e-6);
        if (!exits.length) return { entry, incoming, inside, normal1, exit: null, outgoing: null };
        const exit = exits[0];
        const normal2 = { x: sign * (exit.x - center.x) / radius, y: sign * exit.y / radius };
        const outgoing = refractVector(inside, normal2, index, 1);
        const angle = (v, n) => degrees(Math.acos(Math.max(-1, Math.min(1, v.x * n.x + v.y * n.y))));
        return {
            entry, exit, incoming, inside, outgoing, normal1, normal2,
            entryIncident: angle(incoming, normal1), entryRefracted: angle(inside, normal1),
            exitIncident: angle(inside, normal2), exitRefracted: outgoing ? angle(outgoing, normal2) : null
        };
    }

    function ellipsePath(a, c, height, targetOffset = 0) {
        if (!Number.isFinite(a) || !Number.isFinite(c) || a <= c || c <= 0 || !Number.isFinite(height) || height < 0 || height > 1 || !Number.isFinite(targetOffset)) {
            throw new RangeError('Parâmetros inválidos para o espelho elíptico.');
        }
        const t = height * Math.PI;
        const point = { x: a * Math.cos(t), y: Math.sqrt(a * a - c * c) * Math.sin(t) };
        const length = Math.hypot(point.x + c, point.y) + Math.hypot(point.x - c, point.y - targetOffset);
        return { point, length };
    }

    const api = { snell, image, film, thicknessForFringe, thicknessFromVolume, filmDisplacement, thicknessFromDisplacement, lensRay, ellipsePath };
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.RefractionLabPhysics = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
