// ==========================================
// Main Application Script
// Theme & Navigation Management
// ==========================================

// Theme management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeToggle(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeToggle(newTheme);
}

function updateThemeToggle(theme) {
    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
        toggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

// Navigation
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    const sections = document.querySelectorAll('section');

    const updateActiveLink = (targetId) => {
        navLinks.forEach(l => l.classList.remove('active'));
        sidebarLinks.forEach(l => l.classList.remove('active'));
        
        const activeNavLink = document.querySelector(`.nav-link[href="#${targetId}"]`);
        const activeSidebarLink = document.querySelector(`.sidebar-link[href="#${targetId}"]`);
        
        if (activeNavLink) activeNavLink.classList.add('active');
        if (activeSidebarLink) activeSidebarLink.classList.add('active');
    };

    // Sidebar link click handler
    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);

            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                updateActiveLink(targetId);
            }
        });
    });

    // Nav link click handler
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);

            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                updateActiveLink(targetId);
            }
        });
    });

    // Intersection Observer for active link highlighting on scroll
    const observerOptions = {
        root: null,
        rootMargin: '-20% 0px -80% 0px',
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                updateActiveLink(id);
            }
        });
    }, observerOptions);

    sections.forEach(section => observer.observe(section));
}

// Back to top
function initBackToTop() {
    const backToTopBtn = document.getElementById('back-to-top');

    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                backToTopBtn.classList.add('show');
            } else {
                backToTopBtn.classList.remove('show');
            }
        });

        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
}

// Initialize all on DOM loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Main script initialized');
    initTheme();
    initNavigation();
    initBackToTop();
});

// Volt-ampere graph
let vaChart;
function updateGraph() {
    const x = parseFloat(document.getElementById('x-input').value);
    const v = parseFloat(document.getElementById('v-input').value);
    const f = parseFloat(document.getElementById('f-input').value);
    const m = parseFloat(document.getElementById('m-input').value);
    const uHan = parseFloat(document.getElementById('u-han').value);
    const uIon = parseFloat(document.getElementById('u-ion').value);

    const ctx = document.getElementById('va-graph').getContext('2d');
    const uValues = [];
    const iValues = [];
    const backgroundColors = [];
    const borderColors = [];

    for (let u = 0; u <= 1000; u += 10) {
        let i;
        if (u < uHan) {
            i = 1e-10 * u * Math.sqrt(x);
            backgroundColors.push('rgba(239, 68, 68, 0.1)');
            borderColors.push('#ef4444');
        } else if (u < uIon) {
            i = 0.924e-13 * v * f * x;
            backgroundColors.push('rgba(34, 197, 94, 0.1)');
            borderColors.push('#22c55e');
        } else {
            i = 0.924e-13 * v * f * x * m;
            backgroundColors.push('rgba(168, 85, 247, 0.1)');
            borderColors.push('#a855f7');
        }
        uValues.push(u);
        iValues.push(i);
    }

    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const textColor = theme === 'dark' ? '#f1f5f9' : '#1e293b';
    const gridColor = theme === 'dark' ? '#334155' : '#e2e8f0';

    if (vaChart) {
        vaChart.destroy();
    }

    vaChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: uValues,
            datasets: [{
                label: 'I (А)',
                data: iValues,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                fill: false,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'U (В)',
                        color: textColor
                    },
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'I (А)',
                        color: textColor
                    },
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: textColor
                    }
                }
            }
        }
    });
}

// Format scientific notation for result
function toScientific(value) {
    if (!isFinite(value) || Math.abs(value) < 1e-18) return '0';
    const exponent = Math.floor(Math.log10(Math.abs(value)));
    const mantissa = value / Math.pow(10, exponent);
    return `${mantissa.toFixed(2)} × 10^${exponent}`;
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function updateMeter(U) {
    const needle = document.getElementById('meter-needle');
    if (!needle) return;

    const minAngle = -45;
    const maxAngle = 45;
    const norm = clamp((U - 50) / 950, 0, 1);
    const angle = minAngle + norm * (maxAngle - minAngle);

    needle.style.transform = `rotate(${angle}deg)`;
}

function updateChamberParticles(X, U) {
    const svg = document.getElementById('ion-chamber-svg');
    if (!svg) return;

    const existing = svg.querySelectorAll('.chamber-particle');
    existing.forEach(e => e.remove());

    const count = clamp(Math.round(X / 20), 5, 35);
    const fieldPower = clamp(U / 1000, 0.1, 1);

    for (let i = 0; i < count; i++) {
        const isElectron = Math.random() < 0.55;
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');

        const startX = 70 + Math.random() * 180;
        const startY = 70 + Math.random() * 230;

        circle.setAttribute('cx', startX);
        circle.setAttribute('cy', startY);
        circle.setAttribute('r', isElectron ? 2.2 : 2.8);
        circle.setAttribute('fill', isElectron ? '#06b6d4' : '#fb923c');
        circle.setAttribute('opacity', '0.85');
        circle.classList.add('chamber-particle');

        const dx = isElectron ? 12 * fieldPower : -12 * fieldPower;
        const dy = (Math.random() - 0.5) * 30;
        const duration = 1000 + Math.random() * 900;

        svg.appendChild(circle);

        const startTime = performance.now();

        function animateFrame(now) {
            const t = (now - startTime) / duration;
            if (t >= 1) {
                circle.remove();
                return;
            }
            circle.setAttribute('cx', startX + dx * t);
            circle.setAttribute('cy', startY + dy * t);
            circle.setAttribute('opacity', (1 - t).toFixed(2));
            requestAnimationFrame(animateFrame);
        }

        requestAnimationFrame(animateFrame);
    }
}

// Legacy formula + lab style current model
function calculateI() {
    const xInput = document.getElementById('sim-x');
    const uInput = document.getElementById('sim-u');
    const x = clamp(Number(xInput.value) || 0, 0, 1000);
    const u = clamp(Number(uInput.value) || 0, 0, 1000);

    const uHan = 100;
    const uIon = 500;
    const v = 10;
    const f = 1;
    const m = 100;

    let i = 0;
    let regime = 'Рекомбинацийн муж';

    if (u < uHan) {
        i = 1e-10 * u * Math.sqrt(x);
        regime = 'Рекомбинацийн муж';
    } else if (u < uIon) {
        i = 0.924e-13 * v * f * x;
        regime = 'Ханасан муж';
    } else {
        i = 0.924e-13 * v * f * x * m;
        regime = 'Хүчтэй ионжилтын муж';
    }

    const iA = i;
    const iFormatted = toScientific(iA);

    document.getElementById('result-i').textContent = iFormatted + ' A';
    document.getElementById('result-x-val').textContent = x.toFixed(0);
    document.getElementById('result-u-val').textContent = u.toFixed(0);
    document.getElementById('result-regime').textContent = regime;

    updateMeter(u);
    updateChamberParticles(x, u);
}

let simulationInterval = null;

function startLegacySimulation() {
    document.getElementById('simulation-status').textContent = 'Active';
    document.getElementById('start-btn').disabled = true;
    document.getElementById('stop-btn').disabled = false;

    if (simulationInterval) clearInterval(simulationInterval);
    simulationInterval = setInterval(calculateI, 250);
}

function stopLegacySimulation() {
    document.getElementById('simulation-status').textContent = 'Inactive';
    document.getElementById('start-btn').disabled = false;
    document.getElementById('stop-btn').disabled = true;

    if (simulationInterval) clearInterval(simulationInterval);
}

function resetLegacySimulation() {
    stopLegacySimulation();
    document.getElementById('sim-x').value = 100;
    document.getElementById('sim-u').value = 200;
    document.getElementById('result-i').textContent = '0 A';
    document.getElementById('result-x-val').textContent = '100';
    document.getElementById('result-u-val').textContent = '200';
    document.getElementById('result-regime').textContent = 'Рекомбинацийн муж';
    document.getElementById('simulation-status').textContent = 'Inactive';
    document.getElementById('meter-needle').style.transform = 'rotate(-45deg)';
    const svg = document.getElementById('ion-chamber-svg');
    if (svg) svg.querySelectorAll('.chamber-particle').forEach(n => n.remove());
}

// initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('start-btn');
    const stopBtn = document.getElementById('stop-btn');
    const resetBtn = document.getElementById('reset-btn');
    const calcBtn = document.getElementById('calculate-btn');
    const xInput = document.getElementById('sim-x');
    const uInput = document.getElementById('sim-u');

    startBtn.addEventListener('click', startLegacySimulation);
    stopBtn.addEventListener('click', stopLegacySimulation);
    resetBtn.addEventListener('click', resetLegacySimulation);
    calcBtn.addEventListener('click', calculateI);

    xInput.addEventListener('input', calculateI);
    uInput.addEventListener('input', calculateI);

    resetLegacySimulation();
});

// Experiment graph
let expChart;
function drawExperimentGraph() {
    const ctx = document.getElementById('experiment-graph').getContext('2d');
    const xValues = [50, 100, 200, 500];
    const datasets = [];
    const colors = ['#ef4444', '#22c55e', '#3b82f6', '#a855f7'];

    xValues.forEach((x, index) => {
        const uValues = [];
        const iValues = [];
        for (let u = 0; u <= 1000; u += 10) {
            let i;
            const uHan = 100;
            const uIon = 500;
            const v = 10;
            const f = 1;
            const m = 100;
            if (u < uHan) {
                i = 1e-10 * u * Math.sqrt(x);
            } else if (u < uIon) {
                i = 0.924e-13 * v * f * x;
            } else {
                i = 0.924e-13 * v * f * x * m;
            }
            uValues.push(u);
            iValues.push(i);
        }
        datasets.push({
            label: `X = ${x} мкР/цаг`,
            data: iValues,
            borderColor: colors[index],
            backgroundColor: colors[index] + '20',
            fill: false,
            tension: 0.1
        });
    });

    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const textColor = theme === 'dark' ? '#f1f5f9' : '#1e293b';
    const gridColor = theme === 'dark' ? '#334155' : '#e2e8f0';

    if (expChart) {
        expChart.destroy();
    }

    expChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array.from({length: 101}, (_, i) => i * 10),
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'U (В)',
                        color: textColor
                    },
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'I (А)',
                        color: textColor
                    },
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: textColor
                    }
                }
            }
        }
    });
}

// Test
const quizData = [
    {
        question: 'Ионжуулах камерын вольт-амперын тодорхойломжид хэдэн явц байдаг вэ?',
        options: ['2', '3', '4', '5'],
        correct: '3',
        explanation: 'Ионжуулах камерын вольт-амперын тодорхойлолтод Рекомбинаци, Ханасан, Хүчтэй ионжилтын 3 явц байдаг.'
    },
    {
        question: 'Ханасан явцад гүйдлийг ямар томъёогоор илэрхийлнэ вэ?',
        options: ['I = A · U · √X', 'I = 0.924×10^-13 · V · f · X', 'I = 0.924×10^-13 · V · f · X · M', 'I = U / R'],
        correct: 'I = 0.924×10^-13 · V · f · X',
        explanation: 'Ханасан үед гүйдэл нь цацралын интенсит, эзлэхүүн, тоон утгыг хамаардаг тул энэ томъёо ашиглагддаг.'
    },
    {
        question: 'X нэрлэсэн нь ямар хэмжигдэхүүнтэй утга илэрхийлдэг вэ?',
        options: ['Хүчдэл', 'Гүйдэл', 'Шарсан тун', 'Эзлэхүүн'],
        correct: 'Шарсан тун',
        explanation: 'X нь асарсан туны хэмжигдэл бөгөөд энэ нь ионжуулах гүйдлийг тодорхойлдог.'
    },
    {
        question: 'Хүчтэй ионжилтын үед нэмэгдэл M коэффициент яагаад ашиглагдах вэ?',
        options: ['Ионжилтын өсөлт', 'Хүчдлийн хязгаар', 'Гүйдлийн атом', 'Эзлэхүүний бууралт'],
        correct: 'Ионжилтын өсөлт',
        explanation: 'M коэффициент нь ионжуулах явцад нэмэгдэл гүйдлийг заадаг.'
    },
    {
        question: 'Рекомбинацийн үед гүйдэл ямар формулаар тооцогддог вэ?',
        options: ['I = A · U · √X', 'I = 0.924×10^-13 · V · f · X', 'I = A · U²', 'I = V / R'],
        correct: 'I = A · U · √X',
        explanation: 'Рекомбинацийн үед гүйдэл нь хүчдэлтэй шугаман болон шарсан тунаас урвуу шугаман хамаардаг.'
    }
];

let userAnswers = Array(quizData.length).fill(null);
let currentIndex = 0;

function renderQuestion() {
    const card = document.getElementById('question-card');
    const data = quizData[currentIndex];

    const optionsHtml = data.options.map((option, idx) => {
        const isChecked = userAnswers[currentIndex] === option;
        const activeClass = isChecked ? 'active' : '';
        return `
            <label class="option ${activeClass}" data-option="${option}" onclick="selectAnswer('${option}')">
                <input type="radio" name="answer" value="${option}" ${isChecked ? 'checked' : ''}>
                <span>${option}</span>
            </label>
        `;
    }).join('');

    card.innerHTML = `
        <h3>Асуулт ${currentIndex + 1}: ${data.question}</h3>
        <div class="options">${optionsHtml}</div>
        <div class="question-metadata">Асуултууд: ${currentIndex + 1}/${quizData.length}</div>
    `;

    document.getElementById('prev-btn').disabled = currentIndex === 0;
    document.getElementById('next-btn').disabled = currentIndex === quizData.length - 1;
}

function selectAnswer(answer) {
    userAnswers[currentIndex] = answer;
    renderQuestion();
}

function nextQuestion() {
    if (currentIndex < quizData.length - 1) {
        currentIndex++;
        renderQuestion();
    }
}

function prevQuestion() {
    if (currentIndex > 0) {
        currentIndex--;
        renderQuestion();
    }
}

function finishExam() {
    const total = quizData.length;
    const correctCount = quizData.reduce((acc, q, idx) => acc + (userAnswers[idx] === q.correct ? 1 : 0), 0);
    const wrongCount = total - correctCount;
    const percentage = Math.round((correctCount / total) * 100);
    let level = '';

    if (percentage >= 90) level = 'Маш сайн';
    else if (percentage >= 75) level = 'Сайн';
    else if (percentage >= 50) level = 'Дунд';
    else level = 'Дахин давтах шаардлагатай';

    const resultPanel = document.getElementById('result-dashboard');
    resultPanel.hidden = false;
    document.getElementById('analysis-panel').hidden = false;
    document.getElementById('exam-actions').hidden = false;

    resultPanel.innerHTML = `
        <h3>Шалгалтын дүн</h3>
        <div class="result-grid">
            <div class="result-item"><strong>Нийт асуулт:</strong><br>${total}</div>
            <div class="result-item"><strong>Зөв хариулсан:</strong><br>${correctCount}</div>
            <div class="result-item"><strong>Буруу:</strong><br>${wrongCount}</div>
            <div class="result-item"><strong>Хувь:</strong><br>${percentage}%</div>
            <div class="result-item" style="grid-column: span 2; background: rgba(37,99,235,0.1);"><strong>Түвшин:</strong><br>${level}</div>
        </div>
    `;

    const analysis = document.getElementById('analysis-panel');
    const analysisHtml = quizData.map((q, idx) => {
        const isCorrect = userAnswers[idx] === q.correct;
        const symbol = isCorrect ? '✔' : '✖';
        const stateText = isCorrect ? 'Зөв' : 'Буруу';
        const answerText = userAnswers[idx] ? userAnswers[idx] : 'Сонголт хийгдээгүй';

        return `
            <div class="analysis-entry">
                <h4>Асуулт ${idx + 1}: ${q.question}</h4>
                <p class="analysis-line">Таны хариулт: ${answerText}</p>
                <p class="analysis-line">Зөв хариулт: ${q.correct}</p>
                <p class="analysis-line">${symbol} ${stateText}</p>
                ${!isCorrect ? `<p class="analysis-line">Тайлбар: ${q.explanation}</p>` : ''}
            </div>
        `;
    }).join('');

    analysis.innerHTML = analysisHtml;

    // Lock UI
    document.getElementById('next-btn').disabled = true;
    document.getElementById('prev-btn').disabled = true;
    document.getElementById('finish-btn').disabled = true;
    const options = document.querySelectorAll('.option');
    options.forEach(option => option.style.pointerEvents = 'none');
}

function restartExam() {
    userAnswers = Array(quizData.length).fill(null);
    currentIndex = 0;
    document.getElementById('result-dashboard').hidden = true;
    document.getElementById('analysis-panel').hidden = true;
    document.getElementById('exam-actions').hidden = true;
    document.getElementById('finish-btn').disabled = false;
    renderQuestion();
}

function reviewWrongAnswers() {
    const incorrectIndexes = quizData
        .map((q, idx) => ({ idx, isCorrect: userAnswers[idx] === q.correct }))
        .filter(item => !item.isCorrect)
        .map(item => item.idx);

    if (!incorrectIndexes.length) {
        alert('Алдаа байхгүй байна. Тестийг дахин шалгаад үзнэ үү.');
        return;
    }

    userAnswers = userAnswers.map((ans, idx) => (incorrectIndexes.includes(idx) ? ans : null));
    currentIndex = incorrectIndexes[0];

    // Reset result data and allow retest
    document.getElementById('result-dashboard').hidden = true;
    document.getElementById('analysis-panel').hidden = true;
    document.getElementById('exam-actions').hidden = true;
    document.getElementById('finish-btn').disabled = false;

    renderQuestion();
}

// Initialize everything
function initQuiz() {
    renderQuestion();
}

// existing initialization function
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initBackToTop();

    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    // Initial graphs
    updateGraph();
    initQuiz();
});