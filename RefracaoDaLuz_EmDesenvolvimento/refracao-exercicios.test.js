const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('./refracao-exercicios.js');

function exerciseForVariant(type, variant) {
    const count = bank.variantCounts[type];
    return bank.createExercise(type, -1, () => (variant + 0.1) / count);
}

test('a atividade tem vinte questões com alternativas únicas e repetição com dados diferentes', () => {
    assert.equal(bank.createExercises().length, 20);
    assert.equal(bank.variantCounts.length, 20);

    bank.variantCounts.forEach((count, type) => {
        assert.ok(count >= 3);
        for (let variant = 0; variant < count; variant++) {
            const exercise = exerciseForVariant(type, variant);
            assert.equal(exercise.variantIndex, variant);
            assert.equal(exercise.options.length, 4);
            assert.equal(new Set(exercise.options).size, 4);
            assert.equal(exercise.options.filter(option => option === exercise.answer).length, 1);
            assert.ok(exercise.question && exercise.explanation);

            const retry = bank.createExercise(type, exercise.variantIndex, () => 0);
            assert.equal(retry.type, exercise.type);
            assert.notEqual(retry.variantIndex, exercise.variantIndex);
            assert.notEqual(retry.question, exercise.question);
            assert.notEqual(retry.id, exercise.id);
        }
    });
});

test('respostas numéricas e conceituais de todas as variantes correspondem aos valores esperados', () => {
    const total = 'Ocorre reflexão interna total; não há raio refratado propagante.';
    const refracted = 'Há raio refratado; não ocorre reflexão interna total.';
    const expected = [
        ['70°', '60°', '50°', '40°'],
        ['1,25', '1,5', '2'],
        ['2,5 × 10⁸ m/s', '2 × 10⁸ m/s', '1,5 × 10⁸ m/s'],
        ['Aproxima-se da normal.', 'Aproxima-se da normal.', 'Afasta-se da normal.', 'Afasta-se da normal.'],
        ['19,5°', '48,6°', '14,5°', '23,6°'],
        ['1,5', '2', '1,25'],
        ['400 nm', '360 nm', '400 nm', '300 nm'],
        ['4 × 10¹⁴ Hz', '5 × 10¹⁴ Hz', '6 × 10¹⁴ Hz'],
        [total, refracted, total, refracted],
        ['A luz violeta.', 'A luz azul.', 'A luz violeta.'],
        ['15 cm', '22,5 cm', '30 cm'],
        ['Virtual, direita e menor.', 'Virtual, direita e menor.', 'Virtual, direita e menor.'],
        ['p′ = 15 cm; imagem real.', 'p′ = -10 cm; imagem virtual.', 'p′ = -20 cm; imagem virtual.'],
        ['100 nm', '90 nm', '75 nm'],
        ['100 nm', '400 nm', '150 nm'],
        Array(3).fill('Na entrada aproxima-se da normal; na saída afasta-se da normal.'),
        ['Os raios convergem aproximadamente para um foco.', 'Os raios divergem, como se viessem de um foco virtual.', 'Os raios convergem aproximadamente para um foco.'],
        ['100 nm', '200 nm', '300 nm'],
        ['100 nm', '100 nm', '100 nm'],
        Array(3).fill('Os caminhos refletidos até a imagem têm o mesmo tempo e satisfazem a lei da reflexão.')
    ];

    expected.forEach((answers, type) => {
        assert.equal(answers.length, bank.variantCounts[type]);
        answers.forEach((answer, variant) => {
            assert.equal(exerciseForVariant(type, variant).answer, answer, `questão ${type + 1}, variante ${variant + 1}`);
        });
    });
});

test('rejeita tipos de questão inexistentes', () => {
    assert.throws(() => bank.createExercise(-1), RangeError);
    assert.throws(() => bank.createExercise(20), RangeError);
});

test('amplia progresso de dez ou quinze para vinte sem alterar respostas, anotações ou tentativas', () => {
    const old = {
        exercises: bank.createExercises().slice(0, 10),
        currentExercise: 3, currentExerciseAttempts: 2, selectedOption: 'teste',
        view: 'exercise', exerciseResults: [{ correct: true }],
        formState: { studyNotes: 'Anotação de teste', finalConclusion: 'Conclusão anterior' },
        aiAnalysis: { score: 10 }
    };
    const before = JSON.stringify(old);
    const upgraded = bank.upgradeSavedState(old);
    assert.equal(JSON.stringify(old), before);
    assert.equal(upgraded.exercises.length, 20);
    assert.deepEqual(upgraded.exercises.slice(0, 10), old.exercises);
    assert.equal(upgraded.currentExercise, 3);
    assert.equal(upgraded.currentExerciseAttempts, 2);
    assert.equal(upgraded.selectedOption, 'teste');
    assert.equal(upgraded.formState, old.formState);
    assert.equal(upgraded.exerciseResults, old.exerciseResults);
    assert.equal(upgraded.aiAnalysis, null);
    assert.equal(bank.upgradeSavedState(upgraded), upgraded);
    for (const view of ['conclusion', 'results']) {
        const finished = bank.upgradeSavedState({ ...old, view });
        assert.equal(finished.currentExercise, 10);
        assert.equal(finished.view, 'exercise');
        assert.equal(finished.currentExerciseAttempts, 0);
        assert.equal(finished.selectedOption, '');
    }
    const fifteen = { ...old, exercises: bank.createExercises().slice(0, 15), view: 'results' };
    const upgradedFifteen = bank.upgradeSavedState(fifteen);
    assert.equal(upgradedFifteen.exercises.length, 20);
    assert.deepEqual(upgradedFifteen.exercises.slice(0, 15), fifteen.exercises);
    assert.equal(upgradedFifteen.currentExercise, 15);
    assert.equal(upgradedFifteen.formState.studyNotes, 'Anotação de teste');
});
