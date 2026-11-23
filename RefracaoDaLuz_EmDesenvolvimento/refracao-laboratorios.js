(function () {
    'use strict';

    const physics = window.RefractionLabPhysics;
    const storageKey = 'simulationLabs:refracao-da-luz:v1';
    const controls = [...document.querySelectorAll('[data-lab-control]')];
    const defaults = Object.fromEntries(controls.map(control => [control.id, control.value]));
    const byId = id => document.getElementById(id);
    const value = id => Number(byId(id).value);
    const format = (number, digits = 1) => number.toLocaleString('pt-BR', { maximumFractionDigits: digits });
    const rad = angle => angle * Math.PI / 180;
    let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let time = 0;
    let frameId = 0;
    let previousFrame = 0;
    let valid = true;
    let storageError = false;
    let fringeThickness = null;
    let volumeThickness = null;
    let distanceThickness = null;

    function storageFailure(error) {
        storageError = true;
        console.error('Não foi possível salvar ou restaurar os controles dos laboratórios.', error);
        byId('labStorageStatus').textContent = 'Não foi possível salvar/restaurar os controles. Verifique o armazenamento do navegador. O progresso dos exercícios é independente.';
    }

    function restore() {
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
            if (saved === null) return;
            if (typeof saved !== 'object' || Array.isArray(saved)) {
                throw new Error('Formato inválido do estado dos laboratórios.');
            }
            controls.forEach(control => {
                if (!Object.hasOwn(saved, control.id)) return;
                const candidate = saved[control.id];
                if (typeof candidate !== 'string'
                    || (control instanceof HTMLSelectElement && ![...control.options].some(option => option.value === candidate))
                    || (control instanceof HTMLInputElement && (!candidate.trim() || !Number.isFinite(Number(candidate))
                        || (control.min !== '' && Number(candidate) < Number(control.min))
                        || (control.max !== '' && Number(candidate) > Number(control.max))))) {
                    throw new Error('Valor salvo inválido em ' + control.id);
                }
                control.value = candidate;
                if (!control.validity.valid) {
                    control.value = defaults[control.id];
                    throw new Error('Valor salvo fora do intervalo em ' + control.id);
                }
            });
        } catch (error) {
            controls.forEach(control => { control.value = defaults[control.id]; });
            storageFailure(error);
        }
    }

    function save() {
        try {
            localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(controls.map(control => [control.id, control.value]))));
            storageError = false;
        } catch (error) {
            storageFailure(error);
        }
    }

    function wavelengthRgb(wavelength) {
        let rgb;
        if (wavelength < 440) rgb = [(440 - wavelength) / 60, 0, 1];
        else if (wavelength < 490) rgb = [0, (wavelength - 440) / 50, 1];
        else if (wavelength < 510) rgb = [0, 1, (510 - wavelength) / 20];
        else if (wavelength < 580) rgb = [(wavelength - 510) / 70, 1, 0];
        else if (wavelength < 645) rgb = [1, (645 - wavelength) / 65, 0];
        else rgb = [1, 0, 0];
        const visibility = wavelength < 420 ? 0.3 + 0.7 * (wavelength - 380) / 40
            : wavelength > 700 ? 0.3 + 0.7 * (750 - wavelength) / 50 : 1;
        return rgb.map(channel => Math.max(0, Math.min(1, channel * visibility)));
    }

    function rgbString(rgb) {
        return 'rgb(' + rgb.map(channel => Math.round(channel)).join(',') + ')';
    }

    function filmState(wavelength = value('filmWavelength')) {
        return physics.film(value('filmOil'), value('filmWater'), value('filmAngle'), value('filmThickness'), wavelength);
    }

    function updateMeasurements() {
        byId('rayAngleValue').textContent = format(value('rayAngle')) + '°';
        byId('rayFocalValue').textContent = format(value('rayFocal')) + ' cm';
        byId('rayDistanceValue').textContent = format(value('rayDistance')) + ' cm';
        if (byId('raySystem').value === 'refraction') {
            const state = physics.snell(value('rayN1'), value('rayN2'), value('rayAngle'));
            byId('rayReadout').textContent = state.refracted === null
                ? 'Reflexão interna total. Ângulo crítico: ' + format(state.critical) + '°. Não há raio transmitido.'
                : 'Ângulo refratado: ' + format(state.refracted) + '°. v₁ ≈ ' + format(state.speed1 / 1e8, 2)
                    + ' × 10⁸ m/s; v₂ ≈ ' + format(state.speed2 / 1e8, 2) + ' × 10⁸ m/s.'
                    + (state.critical === null ? '' : ' Ângulo crítico: ' + format(state.critical) + '°.');
            byId('rayExplanation').textContent = 'n₁ sen θ₁ = n₂ sen θ₂. Varie os índices e a incidência. A frequência não muda; a velocidade e o comprimento de onda variam. O raio refletido faz com a normal o mesmo ângulo que o incidente. Os raios mostram direções, não a divisão da intensidade.';
        } else if (byId('raySystem').value.endsWith('lens')) {
            const state = physics.lensRay(byId('raySystem').value === 'diverging-lens', value('lensIndex'), value('lensHeight'));
            byId('lensHeightValue').textContent = format(value('lensHeight'));
            byId('rayReadout').textContent = state.exit === null
                ? 'O raio atinge a borda da lente antes de chegar à segunda face.'
                : 'Entrada: incidência ' + format(state.entryIncident) + '°, refração ' + format(state.entryRefracted)
                    + '°. Saída: incidência ' + format(state.exitIncident) + '°, '
                    + (state.outgoing ? 'refração ' + format(state.exitRefracted) + '°.' : 'reflexão interna total.');
            byId('rayExplanation').textContent = 'Os ângulos são medidos em relação à normal local de cada face curva. Ao passar do ar para a lente, o raio aproxima-se da normal; ao sair para o ar, afasta-se dela, se houver transmissão. Compare as direções antes, dentro e depois da lente. O feixe incidente é paralelo ao eixo; não se presume uma imagem perfeita.';
        } else {
            const system = byId('raySystem').value;
            const focal = value('rayFocal') * (['diverging-lens', 'convex-mirror'].includes(system) ? -1 : 1);
            const state = physics.image(focal, value('rayDistance'));
            byId('rayReadout').textContent = state.nature === 'infinity'
                ? 'Objeto no foco: raios emergentes paralelos; imagem no infinito (sem imagem a uma distância finita).'
                : 'f = ' + format(focal) + ' cm; p = ' + format(value('rayDistance')) + ' cm; p′ = '
                    + format(state.distance) + ' cm; A = ' + format(state.magnification, 2) + '. Imagem '
                    + (state.nature === 'real' ? 'real' : 'virtual') + ', '
                    + (state.magnification < 0 ? 'invertida' : 'direita') + '.';
            byId('rayExplanation').textContent = '1/f = 1/p + 1/p′; A = −p′/p. Objeto real: p > 0. Foco positivo para lente convergente e espelho côncavo, negativo para lente divergente e espelho convexo. Imagem real: p′ > 0; virtual: p′ < 0. A lente forma imagem real do outro lado; o espelho, à frente. O primeiro raio chega paralelo ao eixo; o segundo passa pelo centro da lente ou atinge o vértice do espelho.';
        }

        byId('filmThicknessRange').value = byId('filmThickness').value;
        byId('filmThicknessValue').textContent = format(value('filmThickness'), 6) + ' nm';
        byId('filmAngleValue').textContent = format(value('filmAngle')) + '°';
        byId('filmWavelengthValue').textContent = byId('filmLight').value === 'white'
            ? 'mistura de 380 a 750 nm' : format(value('filmWavelength')) + ' nm';
        const state = filmState();
        const white = byId('filmLight').value === 'white';
        byId('filmReadout').textContent = 'Ângulo no óleo: ' + format(state.angle) + '°; na água: '
            + format(state.waterAngle) + '°. Δ = 2nd cos θ = ' + format(state.opticalPath) + ' nm. '
            + (white ? 'Luz branca: cada comprimento de onda tem sua própria refletância.'
                : 'Refletância s em ' + value('filmWavelength') + ' nm: ' + format(state.reflectance * 100, 2) + '%.');
        byId('filmExplanation').textContent = 'Reflexão 1 (ar → óleo): '
            + (state.r01 < 0 ? 'inversão de fase de 180°' : 'sem inversão de fase')
            + '. Reflexão 2 (óleo → água): '
            + (Math.abs(state.r12) < 1e-12 ? 'ausente, pois os índices são iguais'
                : state.r12 < 0 ? 'inversão de fase de 180°' : 'sem inversão de fase') + '. '
            + (value('filmThickness') === 0 ? 'Espessura zero: resta a interface ar/água. ' : '')
            + (white ? 'As curvas inferiores não representam a mistura branca; selecione luz monocromática para compará-las.'
                : 'Compare cristas e vales das duas ondas refletidas: em fase, reforçam-se; em oposição, reduzem a reflexão. Amplitudes diferentes impedem cancelamento completo.');

        fringeThickness = null;
        if (white) {
            byId('fringeResult').textContent = 'Escolha luz monocromática para calcular a espessura por uma condição de interferência.';
        } else {
            try {
                fringeThickness = physics.thicknessForFringe(value('filmOil'), value('filmWater'), value('filmAngle'),
                    value('filmWavelength'), value('filmOrder'), byId('filmFringe').value);
                byId('fringeResult').textContent = 'd ≈ ' + format(fringeThickness, 4) + ' nm para m = '
                    + value('filmOrder') + '. Outras ordens fornecem outras espessuras possíveis.';
            } catch (error) {
                if (!(error instanceof RangeError)) throw error;
                byId('fringeResult').textContent = error.message;
            }
        }
        byId('applyFringe').disabled = fringeThickness === null;
        volumeThickness = physics.thicknessFromVolume(value('filmVolume'), value('filmArea'));
        byId('volumeResult').textContent = 'd = ' + format(volumeThickness, 6) + ' nm = '
            + format(volumeThickness / 1000, 7) + ' µm.'
            + (volumeThickness > 10000 ? ' Fora do intervalo visual de 0 a 10.000 nm; diminua o volume ou aumente a área para aplicar.' : '');
        byId('applyVolume').disabled = volumeThickness > 10000;
        distanceThickness = null;
        const separation = physics.filmDisplacement(value('filmThickness'), state.angle);
        const cosine = Math.cos(rad(value('filmAngle')));
        const perpendicular = byId('filmSeparationType').value === 'perpendicular';
        byId('distanceResult').textContent = 'Para a espessura atual, L = ' + format(separation, 3)
            + ' nm e D = ' + format(separation * cosine, 3) + ' nm. ';
        if (Math.abs(state.r12) < 1e-12) {
            byId('distanceResult').textContent += 'Como os índices do óleo e da água são iguais, não há o segundo raio refletido para medir a distância.';
        } else if (state.angle < 1e-10) {
            byId('distanceResult').textContent += 'Incidência normal: L é zero para qualquer espessura; não é possível inverter o cálculo.';
        } else {
            distanceThickness = physics.thicknessFromDisplacement(value('filmSeparation') / (perpendicular ? cosine : 1), state.angle);
            byId('distanceResult').textContent += 'Com ' + (perpendicular ? 'D' : 'L') + ' informado e θ = ' + format(state.angle, 2) + '°, d ≈ '
                + format(distanceThickness, 3) + ' nm.'
                + (distanceThickness > 10000 ? ' Fora do intervalo visual de 0 a 10.000 nm.' : '');
        }
        byId('applyDistance').disabled = distanceThickness === null || distanceThickness > 10000;
        byId('fermatPointValue').textContent = value('fermatPoint') + '%';
        byId('fermatOffsetValue').textContent = value('fermatOffset') + ' unidades';
        const path = physics.ellipsePath(120, 70, value('fermatPoint') / 100, value('fermatOffset'));
        const neighbor = physics.ellipsePath(120, 70, (value('fermatPoint') + 1) / 100, value('fermatOffset'));
        byId('fermatReadout').textContent = 'Caminho selecionado: ' + format(path.length, 2)
            + ' unidades; caminho vizinho: ' + format(neighbor.length, 2)
            + '. Na imagem (deslocamento zero), todos têm 240 unidades.'
            + (value('fermatOffset') === 0 ? ' Os raios refletidos encontram-se na imagem.' : ' Linhas tracejadas: caminhos hipotéticos até o observador deslocado.');
    }

    function prepare(canvas) {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        const ratio = window.devicePixelRatio || 1;
        const width = Math.round(rect.width * ratio);
        const height = Math.round(rect.height * ratio);
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.fillStyle = '#07131d';
        ctx.fillRect(0, 0, rect.width, rect.height);
        ctx.font = '12px Segoe UI, sans-serif';
        ctx.textBaseline = 'middle';
        return { ctx, w: rect.width, h: rect.height };
    }

    function text(ctx, label, x, y, color = '#d7e9ed') {
        ctx.fillStyle = color;
        const available = ctx.canvas.width / ctx.getTransform().a - x - 8;
        ctx.fillText(label, x, y, Math.max(1, available));
    }

    function line(ctx, a, b, color, dashed = false) {
        ctx.beginPath();
        ctx.setLineDash(dashed ? [5, 5] : []);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function ray(ctx, a, b, color, speed = 1) {
        line(ctx, a, b, color);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        if (length < 1) return;
        const angle = Math.atan2(dy, dx);
        const at = { x: a.x + dx * 0.65, y: a.y + dy * 0.65 };
        line(ctx, at, { x: at.x - 7 * Math.cos(angle - 0.4), y: at.y - 7 * Math.sin(angle - 0.4) }, color);
        line(ctx, at, { x: at.x - 7 * Math.cos(angle + 0.4), y: at.y - 7 * Math.sin(angle + 0.4) }, color);
        const travel = (time * 55 * speed % length) / length;
        ctx.beginPath();
        ctx.fillStyle = '#fff';
        ctx.arc(a.x + dx * travel, a.y + dy * travel, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawRefraction(scene) {
        const { ctx, w, h } = scene;
        const n1 = value('rayN1');
        const n2 = value('rayN2');
        const state = physics.snell(n1, n2, value('rayAngle'));
        const center = { x: w / 2, y: h / 2 };
        ctx.fillStyle = '#17384b';
        ctx.fillRect(0, center.y, w, h / 2);
        line(ctx, { x: 0, y: center.y }, { x: w, y: center.y }, '#90e7ff');
        line(ctx, { x: center.x, y: 38 }, { x: center.x, y: h - 20 }, '#9eafb5', true);
        text(ctx, 'Meio 1: n = ' + format(n1, 2), 12, 20);
        text(ctx, 'Meio 2: n = ' + format(n2, 2), 12, h - 18);
        text(ctx, 'normal', center.x + 8, 42);
        const theta = rad(value('rayAngle'));
        const length = Math.min((w * 0.42) / Math.max(0.01, Math.sin(theta)), h * 0.36 / Math.max(0.01, Math.cos(theta)));
        ray(ctx, { x: center.x - Math.sin(theta) * length, y: center.y - Math.cos(theta) * length }, center, '#ffd166', 1 / n1);
        ray(ctx, center, { x: center.x + Math.sin(theta) * length, y: center.y - Math.cos(theta) * length }, '#ff8a9a', 1 / n1);
        if (state.refracted !== null) {
            const angle = rad(state.refracted);
            const size = Math.min(w * 0.42 / Math.max(0.01, Math.sin(angle)), h * 0.36 / Math.max(0.01, Math.cos(angle)));
            ray(ctx, center, { x: center.x + Math.sin(angle) * size, y: center.y + Math.cos(angle) * size }, '#80e3ff', 1 / n2);
            text(ctx, 'θ₂ = ' + format(state.refracted) + '°', center.x + 8, center.y + 38, '#80e3ff');
        } else {
            text(ctx, 'Reflexão interna total', 12, center.y + 40, '#ffb6b6');
        }
        text(ctx, 'θ₁ = ' + value('rayAngle') + '°', Math.max(8, center.x - 83), center.y - 30, '#ffd166');
        text(ctx, 'incidente / refletido / transmitido', 12, h - 42);
    }

    function drawImage(scene) {
        const { ctx, w, h } = scene;
        const system = byId('raySystem').value;
        const mirror = system.endsWith('mirror');
        const divergent = ['diverging-lens', 'convex-mirror'].includes(system);
        const f = value('rayFocal') * (divergent ? -1 : 1);
        const p = value('rayDistance');
        const state = physics.image(f, p);
        const extent = Math.max(p * 1.25, Math.abs(f) * 2.5, Math.min(160, Math.abs(state.distance || 0) * 1.2));
        const sx = (w - 36) / (2 * extent);
        const sy = Math.min(sx, (h - 90) / (2 * Math.max(16, Math.min(50, Math.abs(state.magnification || 0) * 10))));
        const point = (x, y) => ({ x: w / 2 + x * sx, y: h / 2 - y * sy });
        const origin = point(0, 0);
        const object = point(-p, 8);
        const top = point(0, 8);
        line(ctx, { x: 10, y: origin.y }, { x: w - 10, y: origin.y }, '#9eafb5', true);
        const focusPositions = mirror ? [-f, -2 * f] : [-Math.abs(f), Math.abs(f)];
        focusPositions.forEach((position, index) => {
            const mark = point(position, 0);
            line(ctx, { x: mark.x, y: mark.y - 4 }, { x: mark.x, y: mark.y + 4 }, '#d7e9ed');
            text(ctx, mirror ? (index ? '2F' : 'F') : (index ? 'F′' : 'F'), mark.x - 7, mark.y + 16);
        });
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 38, w, h - 48);
        ctx.clip();
        ray(ctx, object, top, '#ffd166');
        ray(ctx, object, origin, '#80e3ff');
        const direction = mirror ? -1 : 1;
        ray(ctx, top, point(direction * extent, 8 - 8 * extent / f), '#ffd166');
        ray(ctx, origin, point(direction * extent, -8 * extent / p), '#80e3ff');
        if (state.nature === 'virtual') {
            const imagePoint = point(direction * state.distance, state.magnification * 8);
            line(ctx, top, imagePoint, '#ffd166', true);
            line(ctx, origin, imagePoint, '#80e3ff', true);
        }
        ctx.restore();
        ctx.beginPath();
        ctx.strokeStyle = '#ade7ff';
        ctx.fillStyle = 'rgba(125,215,255,0.2)';
        ctx.lineWidth = 3;
        const halfHeight = h * 0.33;
        if (mirror) {
            const bend = divergent ? 14 : -14;
            ctx.moveTo(origin.x + bend, origin.y - halfHeight);
            ctx.quadraticCurveTo(origin.x - bend, origin.y, origin.x + bend, origin.y + halfHeight);
        } else if (divergent) {
            ctx.moveTo(origin.x - 10, origin.y - halfHeight);
            ctx.lineTo(origin.x + 10, origin.y - halfHeight);
            ctx.quadraticCurveTo(origin.x - 3, origin.y, origin.x + 10, origin.y + halfHeight);
            ctx.lineTo(origin.x - 10, origin.y + halfHeight);
            ctx.quadraticCurveTo(origin.x + 3, origin.y, origin.x - 10, origin.y - halfHeight);
        } else {
            ctx.moveTo(origin.x, origin.y - halfHeight);
            ctx.bezierCurveTo(origin.x - 20, origin.y - halfHeight / 2, origin.x - 20, origin.y + halfHeight / 2, origin.x, origin.y + halfHeight);
            ctx.bezierCurveTo(origin.x + 20, origin.y + halfHeight / 2, origin.x + 20, origin.y - halfHeight / 2, origin.x, origin.y - halfHeight);
        }
        ctx.fill();
        ctx.stroke();
        function arrowAt(x, height, label, color) {
            const start = point(x, 0);
            const end = point(x, height);
            if (end.x < 10 || end.x > w - 10 || end.y < 42 || end.y > h - 30) return false;
            line(ctx, start, end, color);
            const sign = height < 0 ? -1 : 1;
            line(ctx, end, { x: end.x - 5, y: end.y + sign * 8 }, color);
            line(ctx, end, { x: end.x + 5, y: end.y + sign * 8 }, color);
            text(ctx, label, Math.max(5, Math.min(w - 57, end.x - 22)), end.y - sign * 14, color);
            return true;
        }
        arrowAt(-p, 8, 'Objeto', '#a8ffbf');
        let imageVisible = false;
        if (state.nature !== 'infinity') {
            imageVisible = arrowAt(direction * state.distance, state.magnification * 8, 'Imagem', '#ffb3da');
        }
        text(ctx, state.nature === 'infinity' ? 'Imagem no infinito: raios paralelos'
            : imageVisible ? 'Imagem ' + (state.nature === 'real' ? 'real' : 'virtual')
                : 'Imagem fora da janela: veja os valores abaixo', 10, 20);
        text(ctx, 'Eixo principal; distâncias em cm; desenho esquemático', 10, h - 15);
    }

        function drawLens(scene) {
            const { ctx, w, h } = scene;
            const diverging = byId('raySystem').value === 'diverging-lens';
            const sign = diverging ? -1 : 1;
            const scale = Math.min(w / 360, h / 160);
            const point = (x, y) => ({ x: w / 2 + x * scale, y: h / 2 - y * scale });
            const left = y => -15 + sign * (130 - Math.sqrt(130 * 130 - y * y));
            const right = y => 15 - sign * (130 - Math.sqrt(130 * 130 - y * y));
            line(ctx, point(-170, 0), point(170, 0), '#9eafb5', true);
            ctx.beginPath();
            for (let y = -45; y <= 45; y++) {
                const p = point(left(y), y);
                if (y === -45) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
            }
            for (let y = 45; y >= -45; y--) {
                const p = point(right(y), y);
                ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(125,215,255,0.2)';
            ctx.fill();
            ctx.strokeStyle = '#ade7ff';
            ctx.stroke();
            const state = physics.lensRay(diverging, value('lensIndex'), value('lensHeight'));
            ray(ctx, point(-160, state.entry.y), point(state.entry.x, state.entry.y), '#ffd166');
            line(ctx, point(state.entry.x - 20 * state.normal1.x, state.entry.y - 20 * state.normal1.y),
                point(state.entry.x + 20 * state.normal1.x, state.entry.y + 20 * state.normal1.y), '#d7e9ed', true);
            if (state.exit) {
                ray(ctx, point(state.entry.x, state.entry.y), point(state.exit.x, state.exit.y), '#80e3ff', 1 / value('lensIndex'));
                if (state.outgoing) {
                    ray(ctx, point(state.exit.x, state.exit.y), point(state.exit.x + 120 * state.outgoing.x, state.exit.y + 120 * state.outgoing.y), '#ff9db7');
                }
                const p = state.exit;
                const n = state.normal2;
                line(ctx, point(p.x - 20 * n.x, p.y - 20 * n.y), point(p.x + 20 * n.x, p.y + 20 * n.y), '#d7e9ed', true);
            } else {
                const travel = (45 - state.entry.y) / state.inside.y;
                ray(ctx, point(state.entry.x, state.entry.y), point(state.entry.x + travel * state.inside.x, 45), '#80e3ff', 1 / value('lensIndex'));
            }
            text(ctx, 'Ar → lente → ar | tracejado: normais locais', 10, 20);
            text(ctx, 'Incidente / dentro da lente / emergente', 10, h - 16);
        }

        function drawFermat(scene) {
            const { ctx, w, h } = scene;
            const scale = Math.min((w - 50) / 280, (h - 60) / 150);
            const point = (x, y) => ({ x: w / 2 + x * scale, y: h * 0.79 - y * scale });
            const source = point(-70, 0);
            const target = point(70, value('fermatOffset'));
            ctx.beginPath();
            for (let i = 0; i <= 100; i++) {
                const p = physics.ellipsePath(120, 70, i / 100).point;
                const at = point(p.x, p.y);
                if (i === 0) ctx.moveTo(at.x, at.y); else ctx.lineTo(at.x, at.y);
            }
            ctx.strokeStyle = '#ade7ff';
            ctx.lineWidth = 3;
            ctx.stroke();
            for (const fraction of [0.2, 0.35, 0.5, 0.65, 0.8, value('fermatPoint') / 100]) {
                const p = physics.ellipsePath(120, 70, fraction, value('fermatOffset')).point;
                const at = point(p.x, p.y);
                const selected = fraction === value('fermatPoint') / 100;
                const color = selected ? '#ffd166' : '#80e3ff';
                if (value('fermatOffset') === 0) {
                    ray(ctx, source, at, color);
                    ray(ctx, at, target, color);
                } else {
                    line(ctx, source, at, color, true);
                    line(ctx, at, target, color, true);
                }
                [source, target].forEach((p, index) => {
                    ctx.beginPath();
                    ctx.fillStyle = index ? '#ffb3da' : '#ffd166';
                    ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
                    ctx.fill();
                });
            }
            text(ctx, 'Fonte', source.x - 18, source.y + 18, '#ffd166');
            text(ctx, value('fermatOffset') === 0 ? 'Imagem' : 'Observador', target.x - 15, target.y + 18, '#ffb3da');
            text(ctx, 'Espelho elíptico ideal', 10, 20);
        }
    function reflectedColor() {
        if (byId('filmLight').value !== 'white') {
            const state = filmState();
            return wavelengthRgb(value('filmWavelength')).map(channel => channel * Math.sqrt(state.reflectance) * 255);
        }
        const total = [0, 0, 0];
        const weights = [0, 0, 0];
        for (let wavelength = 380; wavelength <= 750; wavelength += 10) {
            const color = wavelengthRgb(wavelength);
            const reflection = filmState(wavelength).reflectance;
            color.forEach((channel, index) => {
                total[index] += channel * reflection;
                weights[index] += channel;
            });
        }
        return total.map((channel, index) => 255 * Math.sqrt(channel / weights[index]));
    }

    function drawFilm(scene) {
        const { ctx, w, h } = scene;
        const state = filmState();
        const theta = rad(value('filmAngle'));
        const inside = rad(state.angle);
        const surfaceY = h * 0.19;
        const gap = value('filmThickness') === 0 ? 0
            : Math.min(24 + 65 * value('filmThickness') / (value('filmThickness') + 500), w * 0.13 / Math.max(1, Math.tan(inside)));
        const bottomY = surfaceY + gap;
        ctx.fillStyle = '#554a20';
        ctx.fillRect(0, surfaceY, w, gap);
        ctx.fillStyle = '#143a55';
        ctx.fillRect(0, bottomY, w, h * 0.59 - bottomY);
        line(ctx, { x: 0, y: surfaceY }, { x: w, y: surfaceY }, '#e7dc9b');
        line(ctx, { x: 0, y: bottomY }, { x: w, y: bottomY }, '#80e3ff');
        const a = { x: w * 0.20, y: surfaceY };
        const b = { x: a.x + gap * Math.tan(inside), y: bottomY };
        const c = { x: b.x + gap * Math.tan(inside), y: surfaceY };
        const length = Math.min(surfaceY * 0.7 / Math.max(0.01, Math.cos(theta)), w * 0.18 / Math.max(0.01, Math.sin(theta)));
        const color = byId('filmLight').value === 'white' ? '#fff' : rgbString(wavelengthRgb(value('filmWavelength')).map(channel => 100 + 155 * channel));
        line(ctx, { x: a.x, y: 20 }, { x: a.x, y: bottomY + 18 }, '#b8c5c8', true);
        text(ctx, 'A', a.x - 12, surfaceY + 15);
        text(ctx, 'C', c.x + 3, surfaceY + 15);
        ray(ctx, { x: a.x - length * Math.sin(theta), y: a.y - length * Math.cos(theta) }, a, color);
        ray(ctx, a, { x: a.x + length * Math.sin(theta), y: a.y - length * Math.cos(theta) }, color);
        if (gap) {
            ray(ctx, a, b, color, 1 / value('filmOil'));
            if (Math.abs(state.r12) > 1e-12) {
                ray(ctx, b, c, color, 1 / value('filmOil'));
                ray(ctx, c, { x: c.x + length * Math.sin(theta), y: c.y - length * Math.cos(theta) }, color);
            }
            const transmitted = rad(state.waterAngle);
            const travel = Math.max(0, h * 0.56 - bottomY);
            ray(ctx, b, { x: b.x + travel * Math.tan(transmitted), y: bottomY + travel }, '#7bd0ed', 1 / value('filmWater'));
        } else {
            const transmitted = rad(state.waterAngle);
            const travel = h * 0.56 - surfaceY;
            ray(ctx, a, { x: a.x + travel * Math.tan(transmitted), y: surfaceY + travel }, '#7bd0ed', 1 / value('filmWater'));
        }
        text(ctx, 'Ar (n = 1)', 9, 15);
        text(ctx, 'Óleo: ' + format(value('filmThickness')) + ' nm', w * 0.52, surfaceY + 11);
        text(ctx, 'Água', 9, Math.max(bottomY + 18, h * 0.53));
        ctx.beginPath();
        ctx.arc(w * 0.82, h * 0.40, Math.min(44, w * 0.1), 0, Math.PI * 2);
        ctx.fillStyle = rgbString(reflectedColor());
        ctx.fill();
        ctx.strokeStyle = '#a4bac4';
        ctx.stroke();
        text(ctx, 'Mancha (cor ilustrativa)', Math.max(5, w * 0.82 - 65), h * 0.56);
        if (byId('filmLight').value === 'white') {
            text(ctx, 'Luz branca: superposição de muitas frequências.', 9, h * 0.72);
            text(ctx, 'Use luz monocromática para ver as duas ondas.', 9, h * 0.82);
            return;
        }
        text(ctx, 'Ondas 1 e 2; cores das curvas só para distingui-las', 9, h * 0.65);
        const amplitudes = [Math.abs(state.r01), Math.abs((1 - state.r01 ** 2) * state.r12)];
        const scale = Math.max(...amplitudes, 0.01);
        amplitudes.forEach((amplitude, index) => {
            const baseline = h * (0.77 + index * 0.15);
            const phase = index === 0 ? (state.r01 < 0 ? Math.PI : 0)
                : state.phase + (state.r12 < 0 ? Math.PI : 0);
            ctx.beginPath();
            ctx.strokeStyle = index ? '#80e3ff' : '#ffd166';
            ctx.lineWidth = 2;
            for (let x = 25; x < w - 10; x += 2) {
                const y = baseline + 17 * amplitude / scale * Math.cos((x - 25) * 8 * Math.PI / (w - 35) - time * 3 + phase);
                if (x === 25) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
            text(ctx, String(index + 1), 9, baseline);
        });
    }

    function render() {
        if (!valid) return;
        const mode = byId('labMode').value;
        if (mode === 'rays') {
            const scene = prepare(byId('raysCanvas'));
            if (scene) {
                if (byId('raySystem').value === 'refraction') drawRefraction(scene);
                else if (byId('raySystem').value.endsWith('lens')) drawLens(scene);
                else drawImage(scene);
            }
        } else if (mode === 'film') {
            const scene = prepare(byId('filmCanvas'));
            if (scene) drawFilm(scene);
        } else if (mode === 'fermat') {
            const scene = prepare(byId('fermatCanvas'));
            if (scene) drawFermat(scene);
        }
    }

    function animate(timestamp) {
        if (previousFrame) time += Math.min(0.05, (timestamp - previousFrame) / 1000);
        previousFrame = timestamp;
        render();
        frameId = window.requestAnimationFrame(animate);
    }

    function schedule() {
        window.cancelAnimationFrame(frameId);
        previousFrame = 0;
        if (running && byId('labMode').value !== 'phet' && !document.hidden) {
            frameId = window.requestAnimationFrame(animate);
        }
    }

    function refresh(persist = true) {
        const mode = byId('labMode').value;
        ['phet', 'rays', 'film', 'fermat'].forEach(name => { byId(name + 'Lab').hidden = name !== mode; });
        const refraction = byId('raySystem').value === 'refraction';
        const lens = byId('raySystem').value.endsWith('lens');
        byId('refractionControls').hidden = !refraction;
        byId('imageControls').hidden = refraction || lens;
        byId('lensControls').hidden = !lens;
        byId('filmWavelength').disabled = byId('filmLight').value === 'white';
        const invalid = controls.find(control => !control.validity.valid || (control instanceof HTMLInputElement && !control.value.trim()));
        valid = !invalid;
        if (!valid) {
            byId('labStorageStatus').textContent = 'Valor inválido em ' + (invalid.labels[0]?.textContent.trim() || invalid.id)
                + '. Respeite o intervalo informado no controle; os valores inválidos não serão salvos.';
            byId('applyVolume').disabled = true;
            byId('applyFringe').disabled = true;
            byId('applyDistance').disabled = true;
            schedule();
            return;
        }
        updateMeasurements();
        if (persist) save();
        if (!storageError) byId('labStorageStatus').textContent = 'Os controles ficam salvos neste navegador; o progresso dos exercícios permanece independente.';
        document.querySelectorAll('.lab-play').forEach(button => {
            button.textContent = running ? 'Pausar animação' : 'Iniciar animação';
            button.setAttribute('aria-pressed', String(running));
        });
        render();
        schedule();
    }

    function applyThickness(thickness) {
        if (thickness === null || !Number.isFinite(thickness) || thickness < 0 || thickness > 10000) {
            throw new RangeError('Espessura fora do intervalo do laboratório.');
        }
        byId('filmThickness').value = String(Number(thickness.toPrecision(12)));
        refresh();
    }

    restore();
    controls.forEach(control => {
        control.addEventListener(control instanceof HTMLSelectElement ? 'change' : 'input', () => refresh());
    });
    byId('filmThicknessRange').addEventListener('input', () => {
        byId('filmThickness').value = byId('filmThicknessRange').value;
        refresh();
    });
    document.querySelectorAll('[data-wavelength]').forEach(button => {
        button.addEventListener('click', () => {
            byId('filmLight').value = 'mono';
            byId('filmWavelength').value = button.dataset.wavelength;
            refresh();
        });
    });
    document.querySelectorAll('.lab-play').forEach(button => {
        button.addEventListener('click', () => { running = !running; refresh(false); });
    });
    document.querySelectorAll('.lab-reset').forEach(button => {
        button.addEventListener('click', () => {
            const view = button.closest('.lab-view');
            controls.filter(control => view.contains(control)).forEach(control => { control.value = defaults[control.id]; });
            time = 0;
            refresh();
        });
    });
    byId('applyFringe').addEventListener('click', () => applyThickness(fringeThickness));
    byId('applyVolume').addEventListener('click', () => applyThickness(volumeThickness));
    byId('applyDistance').addEventListener('click', () => applyThickness(distanceThickness));
    window.addEventListener('resize', render);
    document.addEventListener('visibilitychange', schedule);
    refresh(false);
})();
