const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbye5ZFZ95mUfkdUD_iZvFEvHUPww7-t_dKZQaDtvC72PqJhJtdPLs3FHeNFG6SfztXlVQ/exec';
const grade = new URLSearchParams(window.location.search).get('serie');
const validGrade = grade === '2o ano' || grade === '3o ano';
const evaluationName = validGrade ? `Avaliação Final do ${grade[0]}º ano` : '';

const introScreen = document.getElementById('intro-screen');
const examScreen = document.getElementById('exam-screen');
const resultScreen = document.getElementById('result-screen');
const introForm = document.getElementById('intro-form');
const examForm = document.getElementById('exam-form');
const questionList = document.getElementById('question-list');
const introStatus = document.getElementById('intro-status');
const examStatus = document.getElementById('exam-status');
const resultStatus = document.getElementById('result-status');
const progressFill = document.getElementById('progress-fill');
const progressLabel = document.getElementById('progress-label');
const studentSummary = document.getElementById('student-summary');
const state = { profile: null, result: null, questionPairs: [], examQuestions: [] };

if (validGrade) {
    document.getElementById('grade-choice').hidden = true;
    document.getElementById('evaluation-title').textContent = evaluationName;
    document.title = evaluationName;
    document.getElementById('intro-form').hidden = false;
    if (!document.getElementById('studentSheet')) {
        showStatus(introStatus, 'Não foi possível carregar o sistema de identificação das simulações. Recarregue a página.', 'error');
        introForm.querySelector('button[type="submit"]').disabled = true;
    } else {
        ['criticismInput', 'finalConclusion'].forEach((id) => {
            const field = document.getElementById(id);
            field.required = false;
            field.closest('.form-row').hidden = true;
        });
        document.getElementById('emailStatus').hidden = true;
        document.getElementById('sendResults').hidden = true;
        document.querySelector('label[for="studentEmail"]').textContent = 'E-mail (opcional):';
        const sheetSelect = document.getElementById('studentSheet');
        const filterSheets = () => {
            Array.from(sheetSelect.options).forEach((option) => {
                if (option.value && !new RegExp(`(?:^|\\s)${grade[0]}[oº°]\\s+ano\\s+[A-Z](?:\\s|$)`, 'i').test(option.value)) {
                    option.remove();
                }
            });
        };
        new MutationObserver(filterSheets).observe(sheetSelect, { childList: true });
        filterSheets();
        resetExamForGrade();
        attachEvents();
    }
}

function attachEvents() {
    introForm.addEventListener('submit', handleIntroSubmit);
    examForm.addEventListener('change', () => {
        clearStatus(examStatus);
        updateProgress();
    });
    examForm.addEventListener('submit', handleExamSubmit);
    document.getElementById('back-button').addEventListener('click', () => showScreen('intro'));
    document.getElementById('restart-button').addEventListener('click', restartApplication);
    document.getElementById('retry-send').addEventListener('click', sendResultToSheet);
    document.getElementById('find-pending').addEventListener('click', focusFirstUnanswered);
}

function resetExamForGrade() {
    state.questionPairs = buildQuestionPairs(grade);
    state.examQuestions = shuffleQuestions(state.questionPairs.flatMap((pair) => pair.questions.map((question, index) => ({
        ...question,
        id: `par-${pair.pairIndex}-questao-${index + 1}`,
        pairIndex: pair.pairIndex,
        theme: pair.theme
    }))));
    renderQuestionCards();
    document.getElementById('result-pairs').textContent = `0/${state.questionPairs.length}`;
    document.getElementById('result-individual').textContent = `0/${state.examQuestions.length}`;
    updateProgress();
}

function renderQuestionCards() {
    questionList.innerHTML = state.examQuestions.map((question, index) => `
        <article class="question-card pending" data-question-card="${question.id}">
            <div class="pair-head"><span class="question-number">Questão ${index + 1}</span><span class="question-state">Pendente</span><span class="pair-tag">${escapeHtml(question.theme)}</span></div>
            <p>${escapeHtml(question.text)}</p>
            <div class="options">
                <label class="option"><input type="radio" name="q-${question.id}" value="C" required><span>Certo</span></label>
                <label class="option"><input type="radio" name="q-${question.id}" value="E" required><span>Errado</span></label>
            </div>
        </article>
    `).join('');
}

function handleIntroSubmit(event) {
    event.preventDefault();
    clearStatus(introStatus);
    const sheetName = document.getElementById('studentSheet').value;
    const selectedName = document.getElementById('studentNameSelect').value;
    const manualName = document.getElementById('studentNameManual').value.trim();
    const turma = document.getElementById('studentClass').value;
    const sheetGrade = document.getElementById('studentGrade').value;
    if (sessionStorage.getItem('simulationEnhancer:student-access-auth') !== '1') {
        showStatus(introStatus, 'Libere o acesso com a senha antes de iniciar.', 'warning');
        return;
    }
    if (!sheetName || sheetGrade !== grade || !turma || !selectedName || (selectedName === '__OTHER__' && !manualName)) {
        showStatus(introStatus, 'Selecione uma turma desta série e informe seu nome completo.', 'warning');
        return;
    }
    state.profile = {
        serie: grade,
        turma,
        nome: selectedName === '__OTHER__' ? manualName : selectedName,
        nomeManual: selectedName === '__OTHER__' ? manualName : '',
        email: document.getElementById('studentEmail').value.trim(),
        sugestoes: document.getElementById('suggestionInput').value.trim(),
        bimestre: document.getElementById('schoolTerm').value,
        trilha: document.getElementById('studentTrail').value,
        sheetName
    };
    updateStudentSummary();
    updateProgress();
    showScreen('exam');
}

function updateStudentSummary() {
    studentSummary.innerHTML = [
        state.profile.nome,
        `Série: ${state.profile.serie}`,
        `Turma: ${state.profile.turma}`,
        `Bimestre: ${state.profile.bimestre.replace('o', 'º')}`,
        evaluationName
    ].map((text, index) => `<span class="summary-pill ${index === 0 ? 'name-pill' : 'detail-pill'}">${escapeHtml(text)}</span>`).join('');
}

function updateProgress() {
    const answered = state.examQuestions.filter((question) => getAnswer(question.id)).length;
    progressLabel.textContent = `${answered} de ${state.examQuestions.length} respondidas`;
    progressFill.style.width = `${state.examQuestions.length ? answered / state.examQuestions.length * 100 : 0}%`;
    document.getElementById('find-pending').disabled = answered === state.examQuestions.length;
    state.examQuestions.forEach((question) => {
        const card = document.querySelector(`[data-question-card="${question.id}"]`);
        if (card) {
            const isAnswered = Boolean(getAnswer(question.id));
            card.classList.toggle('pending', !isAnswered);
            card.classList.toggle('answered', isAnswered);
            card.querySelector('.question-state').textContent = isAnswered ? 'Respondida' : 'Pendente';
        }
    });
}

function getAnswer(id) {
    const answer = examForm.querySelector(`input[name="q-${id}"]:checked`);
    return answer ? answer.value : '';
}

function focusFirstUnanswered() {
    const unanswered = state.examQuestions.find((question) => !getAnswer(question.id));
    if (!unanswered) return;
    const card = document.querySelector(`[data-question-card="${unanswered.id}"]`);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.querySelector('input').focus({ preventScroll: true });
}

async function handleExamSubmit(event) {
    event.preventDefault();
    clearStatus(examStatus);
    const unanswered = state.examQuestions.find((question) => !getAnswer(question.id));
    if (unanswered) {
        const number = state.examQuestions.indexOf(unanswered) + 1;
        showStatus(examStatus, `A questão ${number} está pendente. Responda todas antes de finalizar.`, 'warning');
        focusFirstUnanswered();
        return;
    }
    const answers = state.examQuestions.map((question, index) => ({
        numeroExibido: index + 1,
        numeroOriginal: question.number,
        par: question.pairIndex,
        respostaMarcada: getAnswer(question.id),
        respostaCorreta: question.correct ? 'C' : 'E',
        acertou: getAnswer(question.id) === (question.correct ? 'C' : 'E'),
        tema: question.theme,
        enunciado: question.text
    }));
    const correctPairs = state.questionPairs.filter((pair) => pair.questions.every((question) => {
        const rendered = state.examQuestions.find((item) => item.pairIndex === pair.pairIndex && item.number === question.number);
        return rendered && getAnswer(rendered.id) === (question.correct ? 'C' : 'E');
    })).length;
    state.result = {
        score: Number((correctPairs / state.questionPairs.length * 10).toFixed(1)),
        correctPairs,
        correctIndividuals: answers.filter((answer) => answer.acertou).length,
        answers,
        timestamp: new Date().toISOString()
    };
    fillResultScreen();
    showScreen('result');
    await sendResultToSheet();
}

function fillResultScreen() {
    document.getElementById('result-student').textContent = `${state.profile.nome} · ${state.profile.serie} ${state.profile.turma}`;
    document.getElementById('result-score').textContent = state.result.score.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    document.getElementById('result-pairs').textContent = `${state.result.correctPairs}/${state.questionPairs.length}`;
    document.getElementById('result-individual').textContent = `${state.result.correctIndividuals}/${state.examQuestions.length}`;
}

async function sendResultToSheet() {
    const retryButton = document.getElementById('retry-send');
    retryButton.hidden = true;
    if (!APPS_SCRIPT_URL) {
        showStatus(resultStatus, 'Nota calculada localmente; o endereço de envio não está configurado.', 'warning');
        return;
    }
    const payload = {
        avaliacao: evaluationName,
        atividade: evaluationName,
        simulacao: evaluationName,
        categoria: 'avaliacao-final',
        scoreHeader: evaluationName,
        timestamp: state.result.timestamp,
        serie: state.profile.serie,
        turma: state.profile.turma,
        bimestreAvaliacao: state.profile.bimestre,
        trilha: state.profile.trilha,
        estudante: state.profile.nome,
        estudanteDigitado: state.profile.nomeManual,
        email: state.profile.email,
        sugestoes: state.profile.sugestoes,
        sheetName: state.profile.sheetName,
        totalQuestoes: state.examQuestions.length,
        totalPares: state.questionPairs.length,
        acertosIndividuais: state.result.correctIndividuals,
        paresCorretos: state.result.correctPairs,
        nota: state.result.score,
        notaPercentual: `${Math.round(state.result.score * 10)}%`,
        acertos: `${state.result.correctIndividuals}/${state.examQuestions.length}`,
        acertos_erros: `${state.result.correctIndividuals}/${state.examQuestions.length - state.result.correctIndividuals}`,
        nome_aluno: state.profile.nome,
        data_envio: new Date().toLocaleString('pt-BR'),
        respostas: state.result.answers
    };
    showStatus(resultStatus, `Enviando a nota para a coluna ${evaluationName}...`, 'info');
    try {
        const response = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (!result || result.status !== 'success') {
            throw new Error(result?.message || 'A planilha não confirmou o recebimento.');
        }
        if (result.sheet !== state.profile.sheetName) {
            throw new Error(`A planilha informou a aba "${result.sheet || 'não informada'}", diferente da turma selecionada. Avise o professor antes de reenviar.`);
        }
        showStatus(resultStatus, `Nota registrada na aba ${result.sheet}, coluna ${evaluationName}.`, 'success');
    } catch (error) {
        showStatus(resultStatus, `A nota foi calculada, mas o envio falhou: ${error.message}`, 'error');
        retryButton.hidden = false;
    }
}

function restartApplication() {
    window.location.reload();
}

function showScreen(name) {
    introScreen.classList.toggle('active', name === 'intro');
    examScreen.classList.toggle('active', name === 'exam');
    resultScreen.classList.toggle('active', name === 'result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showStatus(element, message, type) {
    element.textContent = message;
    element.className = `status show ${type}`;
}

function clearStatus(element) {
    element.textContent = '';
    element.className = 'status';
}

function escapeHtml(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function shuffleQuestions(items) {
    const shuffled = shuffleArray(items);
    for (let index = 1; index < shuffled.length; index += 1) {
        if (shuffled[index].pairIndex === shuffled[index - 1].pairIndex) {
            const swapIndex = shuffled.findIndex((candidate, candidateIndex) => candidateIndex > index && candidate.pairIndex !== shuffled[index - 1].pairIndex && (!shuffled[candidateIndex + 1] || shuffled[candidateIndex + 1].pairIndex !== candidate.pairIndex));
            if (swapIndex >= 0) [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }
    }
    return shuffled;
}

function shuffleArray(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }
    return result;
}
