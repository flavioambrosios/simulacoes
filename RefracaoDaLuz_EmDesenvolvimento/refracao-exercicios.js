(function (root) {
    'use strict';

    const physics = typeof module !== 'undefined' && module.exports
        ? require('./optica-modelos.js') : root.RefractionLabPhysics;

    const variants = [
        [20, 30, 40, 50],
        [2.4, 2, 1.5],
        [1.2, 1.5, 2],
        [
            { from: 'ar', n1: 1, to: 'água', n2: 1.33, angle: 30 },
            { from: 'água', n1: 1.33, to: 'vidro', n2: 1.5, angle: 40 },
            { from: 'vidro', n1: 1.5, to: 'ar', n2: 1, angle: 25 },
            { from: 'água', n1: 1.33, to: 'ar', n2: 1, angle: 30 }
        ],
        [
            { n1: 1, n2: 1.5 },
            { n1: 1.5, n2: 1 },
            { n1: 1, n2: 2 },
            { n1: 1.2, n2: 1.5 }
        ],
        [
            { incident: 0.6, refracted: 0.4 },
            { incident: 0.8, refracted: 0.4 },
            { incident: 0.5, refracted: 0.4 }
        ],
        [
            { wavelength: 600, n: 1.5 },
            { wavelength: 540, n: 1.5 },
            { wavelength: 500, n: 1.25 },
            { wavelength: 600, n: 2 }
        ],
        [4, 5, 6],
        [
            { from: 'vidro', n1: 1.5, critical: 41.8, angle: 50 },
            { from: 'vidro', n1: 1.5, critical: 41.8, angle: 30 },
            { from: 'água', n1: 1.33, critical: 48.8, angle: 60 },
            { from: 'água', n1: 1.33, critical: 48.8, angle: 35 }
        ],
        [
            { first: 'vermelha', n1: 1.5, second: 'violeta', n2: 1.53, angle: 30 },
            { first: 'azul', n1: 1.52, second: 'vermelha', n2: 1.49, angle: 40 },
            { first: 'vermelha', n1: 1.48, second: 'violeta', n2: 1.51, angle: 20 }
        ],
        [
            { focal: 10, distance: 30 },
            { focal: 15, distance: 45 },
            { focal: 20, distance: 60 }
        ],
        [
            { focal: -10, distance: 20 },
            { focal: -15, distance: 30 },
            { focal: -20, distance: 40 }
        ],
        [
            { name: 'côncavo', focal: 10, distance: 30 },
            { name: 'convexo', focal: -15, distance: 30 },
            { name: 'côncavo', focal: 20, distance: 10 }
        ],
        [
            { wavelength: 600, oil: 1.5 },
            { wavelength: 540, oil: 1.5 },
            { wavelength: 480, oil: 1.6 }
        ],
        [
            { volume: 1, area: 100 },
            { volume: 2, area: 50 },
            { volume: 3, area: 200 }
        ],
        [
            { material: 'vidro', n: 1.5 },
            { material: 'acrílico', n: 1.49 },
            { material: 'um material transparente', n: 1.6 }
        ],
        [
            { kind: 'convergente', effect: 'convergem' },
            { kind: 'divergente', effect: 'divergem' },
            { kind: 'biconvexa no ar', effect: 'convergem' }
        ],
        [
            { angle: 30, tangent: 0.577, length: 115.4 },
            { angle: 30, tangent: 0.577, length: 230.8 },
            { angle: 30, tangent: 0.577, length: 346.2 }
        ],
        [
            { oil: 1.25, tangent: 0.4364, distance: 75.58 },
            { oil: 1.5, tangent: 0.3536, distance: 61.24 },
            { oil: 2, tangent: 0.2582, distance: 44.72 }
        ],
        [
            { surface: 'espelho elíptico ideal', setting: 'os dois focos da elipse' },
            { surface: 'espelho elíptico idealizado', setting: 'fonte e imagem nos focos' },
            { surface: 'espelho com forma elíptica', setting: 'os focos da curva' }
        ]
    ];

    const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    let nextQuestionId = 0;

    function formatNumber(value, digits = 2) {
        return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits }).format(value);
    }

    function fromMedium(name) {
        return name === 'água' ? 'da água' : 'do ' + name;
    }

    function toMedium(name) {
        return name === 'água' ? 'para a água' : 'para o ' + name;
    }

    function buildQuestion(type, data) {
        const format = formatNumber;
        switch (type) {
            case 0: {
                const answer = (90 - data) + '°';
                return {
                    question: `Um raio forma ${data}° com a superfície que separa dois meios. Qual é seu ângulo de incidência, medido em relação à normal?`,
                    answer,
                    wrong: [data + '°', '90°', '0°'],
                    explanation: `A normal é perpendicular à superfície. Assim, o ângulo de incidência é 90° − ${data}° = ${answer}.`
                };
            }
            case 1: {
                const n = 3 / data;
                return {
                    question: `Em um meio, a velocidade da luz é ${format(data)} × 10⁸ m/s. Usando c = 3 × 10⁸ m/s, qual é o índice de refração desse meio?`,
                    answer: format(n),
                    wrong: [format(data / 3), format(data), '3'],
                    explanation: `Pela relação n = c/v, n = 3/${format(data)} = ${format(n)}. O índice de refração não tem unidade.`
                };
            }
            case 2: {
                const speed = 3 / data;
                const speedText = value => format(value) + ' × 10⁸ m/s';
                return {
                    question: `Um meio tem índice de refração n = ${format(data)}. Se c = 3 × 10⁸ m/s, qual é a velocidade da luz nesse meio?`,
                    answer: speedText(speed),
                    wrong: [speedText(3), speedText(data), speedText(3 * data)],
                    explanation: `De n = c/v, obtemos v = c/n = 3/${format(data)} × 10⁸ = ${speedText(speed)}.`
                };
            }
            case 3: {
                const closer = 'Aproxima-se da normal.';
                const farther = 'Afasta-se da normal.';
                const increases = data.n2 > data.n1;
                return {
                    question: `Um raio passa ${fromMedium(data.from)} (n = ${format(data.n1)}) ${toMedium(data.to)} (n = ${format(data.n2)}), com incidência de ${data.angle}° em relação à normal. Sabendo que existe raio refratado, como ele se comporta?`,
                    answer: increases ? closer : farther,
                    wrong: [increases ? farther : closer, 'Segue exatamente sobre a normal.', 'Mantém a mesma velocidade do meio inicial.'],
                    explanation: increases
                        ? 'Ao entrar em um meio de maior índice, a luz diminui sua velocidade e o raio refratado se aproxima da normal.'
                        : 'Ao entrar em um meio de menor índice, a luz aumenta sua velocidade e o raio refratado se afasta da normal.'
                };
            }
            case 4: {
                const angle = Math.asin(data.n1 * 0.5 / data.n2) * 180 / Math.PI;
                const answer = format(angle, 1) + '°';
                return {
                    question: `A luz passa de um meio com n₁ = ${format(data.n1)} para outro com n₂ = ${format(data.n2)}. O ângulo de incidência é 30° e sen 30° = 0,5. Pela Lei de Snell, qual é o ângulo de refração em relação à normal? Arredonde para uma casa decimal.`,
                    answer,
                    wrong: ['30°', '0°', '90°'],
                    explanation: `Pela Lei de Snell, sen θ₂ = n₁ sen 30°/n₂ = ${format(data.n1)} × 0,5/${format(data.n2)}. Portanto, θ₂ ≈ ${answer}.`
                };
            }
            case 5: {
                const answer = format(data.incident / data.refracted);
                return {
                    question: `Um raio passa do ar (n₁ = 1) para outro meio. Foram medidos sen θ₁ = ${format(data.incident)} e sen θ₂ = ${format(data.refracted)}, com ângulos em relação à normal. Qual é o índice n₂?`,
                    answer,
                    wrong: ['1,25', '1,5', '2', '3'].filter(option => option !== answer),
                    explanation: `De n₁ sen θ₁ = n₂ sen θ₂, resulta n₂ = ${format(data.incident)}/${format(data.refracted)} = ${answer}.`
                };
            }
            case 6: {
                const wavelength = data.wavelength / data.n;
                const wavelengthText = value => format(value, 1) + ' nm';
                return {
                    question: `No vácuo, uma luz monocromática tem comprimento de onda de ${data.wavelength} nm. Ao entrar em um meio de índice ${format(data.n)}, qual é seu comprimento de onda? Arredonde para uma casa decimal, se necessário.`,
                    answer: wavelengthText(wavelength),
                    wrong: [
                        wavelengthText(data.wavelength),
                        wavelengthText(data.wavelength * data.n),
                        wavelengthText(data.wavelength / (data.n * data.n))
                    ],
                    explanation: `A frequência permanece constante; como v = fλ e v = c/n, λ = λ₀/n = ${data.wavelength}/${format(data.n)} = ${wavelengthText(wavelength)}.`
                };
            }
            case 7: {
                const frequencyText = value => format(value) + ' × 10¹⁴ Hz';
                return {
                    question: `Uma luz monocromática de frequência ${frequencyText(data)} passa do ar para o vidro. Qual é sua frequência no vidro?`,
                    answer: frequencyText(data),
                    wrong: [frequencyText(data / 2), frequencyText(data * 2), '0 Hz'],
                    explanation: 'A frequência é determinada pela fonte e permanece a mesma na passagem de um meio para outro; a velocidade e o comprimento de onda mudam.'
                };
            }
            case 8: {
                const total = 'Ocorre reflexão interna total; não há raio refratado propagante.';
                const refracted = 'Há raio refratado; não ocorre reflexão interna total.';
                const isTotal = data.angle > data.critical;
                return {
                    question: `A luz passa ${fromMedium(data.from)} (n₁ = ${format(data.n1)}) para o ar (n₂ = 1). O ângulo crítico é aproximadamente ${format(data.critical, 1)}° e o ângulo de incidência é ${data.angle}°. O que acontece?`,
                    answer: isTotal ? total : refracted,
                    wrong: [
                        isTotal ? refracted : total,
                        'A frequência da luz se torna zero.',
                        'A reflexão interna total acontece em qualquer ângulo.'
                    ],
                    explanation: `A luz vai do maior para o menor índice. Como ${data.angle}° é ${isTotal ? 'maior' : 'menor'} que o ângulo crítico de ${format(data.critical, 1)}°, ${isTotal ? 'ocorre reflexão interna total' : 'existe raio refratado e não ocorre reflexão interna total'}.`
                };
            }
            case 9: {
                const first = `A luz ${data.first}.`;
                const second = `A luz ${data.second}.`;
                const firstHasGreaterIndex = data.n1 > data.n2;
                return {
                    question: `Em um prisma, o índice para a luz ${data.first} é ${format(data.n1)} e para a luz ${data.second} é ${format(data.n2)}. Ambas entram do ar com o mesmo ângulo de incidência de ${data.angle}°. Qual fica mais próxima da normal dentro do prisma?`,
                    answer: firstHasGreaterIndex ? first : second,
                    wrong: [
                        firstHasGreaterIndex ? second : first,
                        'Ambas têm o mesmo ângulo refratado.',
                        'Nenhuma das luzes é refratada.'
                    ],
                    explanation: `Para a mesma incidência, a luz com maior índice no prisma apresenta menor ângulo de refração. A dependência do índice com o comprimento de onda está relacionada à dispersão.`
                };
            }
            case 10: {
                const state = physics.image(data.focal, data.distance);
                return {
                    question: `Um objeto está a ${data.distance} cm de uma lente delgada convergente com f = ${data.focal} cm. Pela equação 1/f = 1/p + 1/p′, qual é a distância p′ da imagem?`,
                    answer: format(state.distance) + ' cm',
                    wrong: [data.distance + ' cm', data.focal + ' cm', format(-state.distance) + ' cm'],
                    explanation: `p′ = fp/(p − f) = ${data.focal} × ${data.distance}/(${data.distance} − ${data.focal}) = ${format(state.distance)} cm. Como p′ > 0, a imagem é real, do outro lado da lente, e invertida.`
                };
            }
            case 11: {
                const state = physics.image(data.focal, data.distance);
                return {
                    question: `Um objeto real está a ${data.distance} cm de uma lente divergente com f = ${data.focal} cm. Quais são as características da imagem?`,
                    answer: 'Virtual, direita e menor.',
                    wrong: ['Real, invertida e menor.', 'Virtual, invertida e maior.', 'Real, direita e maior.'],
                    explanation: `p′ = fp/(p − f) ≈ ${format(state.distance)} cm e A = −p′/p ≈ ${format(state.magnification)}. O valor negativo de p′ indica imagem virtual; 0 < A < 1 indica imagem direita e menor.`
                };
            }
            case 12: {
                const state = physics.image(data.focal, data.distance);
                const position = format(state.distance);
                const opposite = format(-state.distance);
                const nature = state.nature === 'real' ? 'real' : 'virtual';
                const other = nature === 'real' ? 'virtual' : 'real';
                return {
                    question: `Um objeto está a ${data.distance} cm à frente de um espelho ${data.name}, com f = ${data.focal} cm. Adote p′ positivo para imagem real e negativo para virtual. Qual é a posição e a natureza da imagem?`,
                    answer: `p′ = ${position} cm; imagem ${nature}.`,
                    wrong: [`p′ = ${opposite} cm; imagem ${nature}.`, `p′ = ${position} cm; imagem ${other}.`, `p′ = ${opposite} cm; imagem ${other}.`],
                    explanation: `Pela equação de Gauss, p′ = fp/(p − f) = ${position} cm. ${state.nature === 'real' ? 'A imagem é real e está à frente do espelho.' : 'A imagem é virtual e está atrás do espelho.'}`
                };
            }
            case 13: {
                const thickness = physics.thicknessForFringe(data.oil, 1.33, 0, data.wavelength, 0, 'maximum');
                return {
                    question: `Luz de λ₀ = ${data.wavelength} nm incide normalmente do ar (n = 1) sobre óleo (n = ${format(data.oil)}) na água (n = 1,33). Há uma inversão de fase entre as duas reflexões. Qual é a primeira espessura de máximo de reflexão (m = 0)? Use 2nd = (m + ½)λ₀.`,
                    answer: format(thickness) + ' nm',
                    wrong: [format(thickness * 2) + ' nm', format(thickness / 2) + ' nm', data.wavelength + ' nm'],
                    explanation: `Com uma inversão de fase e incidência normal, o primeiro máximo ocorre em d = λ₀/(4n) = ${data.wavelength}/(4 × ${format(data.oil)}) = ${format(thickness)} nm. Outras ordens correspondem a outras espessuras.`
                };
            }
            case 14: {
                const thickness = physics.thicknessFromVolume(data.volume, data.area);
                return {
                    question: `Uma mancha uniforme é formada por ${data.volume} µL de óleo e ocupa ${data.area} cm², sem perdas. Qual é a espessura? Use d (nm) = 10.000 × V (µL)/A (cm²).`,
                    answer: format(thickness) + ' nm',
                    wrong: [format(thickness * 10) + ' nm', format(thickness / 10) + ' nm', format(thickness * 1000) + ' nm'],
                    explanation: `Como d = V/A, d = 10.000 × ${data.volume}/${data.area} = ${format(thickness)} nm. O fator 10.000 converte as unidades µL e cm² para uma espessura em nanômetros.`
                };
            }
            case 15:
                return {
                    question: `Um raio oblíquo entra do ar em uma lente de ${data.material} (n = ${format(data.n)}) e depois retorna ao ar. Como comparar seus ângulos com as normais locais nas duas faces?`,
                    answer: 'Na entrada aproxima-se da normal; na saída afasta-se da normal.',
                    wrong: ['Na entrada afasta-se da normal; na saída aproxima-se.', 'Aproxima-se da normal nas duas faces.', 'Não muda de direção em nenhuma das faces.'],
                    explanation: 'Ao entrar em um meio de maior índice, o ângulo com a normal local diminui; ao sair para um meio de menor índice, aumenta, desde que haja transmissão. As normais das faces curvas têm direções diferentes.'
                };
            case 16:
                return {
                    question: `No ar, um feixe de raios próximos e paralelos ao eixo entra em uma lente ${data.kind}. Após a refração nas duas faces, o que acontece com as direções dos raios?`,
                    answer: data.effect === 'convergem' ? 'Os raios convergem aproximadamente para um foco.' : 'Os raios divergem, como se viessem de um foco virtual.',
                    wrong: data.effect === 'convergem'
                        ? ['Os raios divergem, como se viessem de um foco virtual.', 'Os raios sempre permanecem paralelos.', 'Os raios são refletidos sem entrar na lente.']
                        : ['Os raios convergem aproximadamente para um foco.', 'Os raios sempre permanecem paralelos.', 'Os raios são refletidos sem entrar na lente.'],
                    explanation: 'A mudança de direção ocorre nas duas interfaces. A forma da lente e a diferença entre índices determinam o efeito; o foco é aproximado no modelo de raios próximos ao eixo.'
                };
            case 17: {
                const thickness = physics.thicknessFromDisplacement(data.length, data.angle);
                return {
                    question: `Uma película uniforme tem ângulo de ${data.angle}° dentro do óleo. A distância L medida ao longo da superfície entre o ponto de reflexão direta e o ponto de saída do raio refletido na água é ${format(data.length)} nm. Use tan ${data.angle}° ≈ ${format(data.tangent, 3)} e L = 2d tan θ. Qual é d, em nm? Arredonde ao inteiro.`,
                    answer: Math.round(thickness) + ' nm',
                    wrong: [Math.round(thickness * 2) + ' nm', Math.round(thickness / 2) + ' nm', Math.round(data.length) + ' nm'],
                    explanation: `d = L/(2 tan θ) ≈ ${format(data.length)}/(2 × ${format(data.tangent, 3)}) ≈ ${Math.round(thickness)} nm. Os ângulos são medidos em relação à normal.`
                };
            }
            case 18: {
                const theta = physics.snell(1, data.oil, 30).refracted;
                const thickness = data.distance / (2 * data.tangent * 0.866);
                return {
                    question: `Do ar (n = 1), a luz incide a 30° sobre óleo (n = ${format(data.oil)}). A distância D perpendicular entre o raio refletido diretamente e o que reflete na água é ${format(data.distance, 2)} nm. Use sen 30° = 0,5, cos 30° ≈ 0,866 e, após aplicar Snell, tan θ ≈ ${format(data.tangent, 4)}. Qual é a espessura d = D/(2 tan θ cos 30°)? Arredonde ao inteiro.`,
                    answer: Math.round(thickness) + ' nm',
                    wrong: [Math.round(thickness * 2) + ' nm', Math.round(thickness / 2) + ' nm', Math.round(thickness * 4) + ' nm'],
                    explanation: `Pela lei de Snell, sen θ = 0,5/${format(data.oil)} e θ ≈ ${format(theta, 1)}°. Como D = L cos 30° e L = 2d tan θ, d ≈ ${format(data.distance, 2)}/(2 × ${format(data.tangent, 4)} × 0,866) = ${Math.round(thickness)} nm.`
                };
            }
            case 19:
                return {
                    question: `Em um ${data.surface}, a fonte e o ponto imagem estão em ${data.setting}. Qual explicação combina com o princípio de Fermat?`,
                    answer: 'Os caminhos refletidos até a imagem têm o mesmo tempo e satisfazem a lei da reflexão.',
                    wrong: ['A imagem surge sem propagação da luz.', 'Qualquer caminho até qualquer ponto leva o mesmo tempo.', 'A luz precisa sempre percorrer o menor caminho geométrico, em qualquer situação.'],
                    explanation: 'No espelho elíptico ideal, os caminhos entre os focos têm o mesmo comprimento e, no mesmo meio, o mesmo tempo. O princípio geral exige tempo estacionário, que não é necessariamente mínimo.'
                };
            default:
                throw new RangeError('Tipo de exercício desconhecido.');
        }
    }

    function shuffle(values, random) {
        const result = values.slice();
        for (let index = result.length - 1; index > 0; index--) {
            const other = Math.floor(random() * (index + 1));
            [result[index], result[other]] = [result[other], result[index]];
        }
        return result;
    }

    function createExercise(type, previousVariant = -1, random = Math.random) {
        if (!Number.isInteger(type) || !variants[type]) {
            throw new RangeError('Tipo de exercício desconhecido.');
        }

        const available = variants[type].map((_, index) => index).filter(index => index !== previousVariant);
        const variantIndex = available[Math.floor(random() * available.length)];
        const question = buildQuestion(type, variants[type][variantIndex]);
        const options = [question.answer, ...question.wrong];
        if (options.length !== 4 || new Set(options).size !== 4) {
            throw new Error('O exercício deve ter quatro alternativas distintas.');
        }

        return {
            type,
            variantIndex,
            id: sessionId + '-' + (++nextQuestionId),
            question: question.question,
            answer: question.answer,
            explanation: question.explanation,
            options: shuffle(options, random),
            status: 'unanswered',
            selectedValue: ''
        };
    }

    function createExercises() {
        return variants.map((_, type) => createExercise(type));
    }

    function upgradeSavedState(state) {
        if (!state || !Array.isArray(state.exercises) || ![10, 15].includes(state.exercises.length)
            || !state.exercises.every((exercise, index) => exercise.type === index)) {
            return state;
        }
        const oldCount = state.exercises.length;
        const completed = ['conclusion', 'results'].includes(state.view);
        return {
            ...state,
            exercises: [...state.exercises, ...variants.slice(oldCount).map((_, index) => createExercise(index + oldCount))],
            currentExercise: completed ? oldCount : state.currentExercise,
            currentExerciseAttempts: completed ? 0 : state.currentExerciseAttempts,
            selectedOption: completed ? '' : state.selectedOption,
            view: 'exercise',
            aiAnalysis: null
        };
    }

    const api = {
        createExercise,
        createExercises,
        upgradeSavedState,
        variantCounts: variants.map(items => items.length)
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        root.RefractionExercises = api;
    }
})(globalThis);
