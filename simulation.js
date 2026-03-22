// ==========================================
// Ионжуулах камерын лабораторийн симуляц
// Ionization Chamber Laboratory Simulation
// ==========================================

// ========== PHYSICS CONSTANTS & PARAMETERS ==========

const PHYSICS = {
    // Базовый коэффициент (k1 = 0.924 × 10⁻¹³)
    k1: 0.924e-13,
    
    // Рекомбинацийн параметр (recombination)
    beta: 10,
    
    // Сатурацийн параметр (saturation)
    alpha: 0.5,
    
    // Фонийн гүйдэл (background current) в пикоампер
    backgroundCurrent: 1,
    
    // Дуу чимээ (noise) хувь
    noisePercent: 2,
    
    // Шүүлтүүрийн коэффициент gamma (низкочастотный фильтр)
    gamma: 0.15,
    
    // Максимум гүйдэл (saturation limit) μA
    maxCurrent: 100
};

// ========== SIMULATION STATE ==========

const STATE = {
    isRunning: false,
    displayedCurrent: 0,
    rawCurrent: 0,
    animationFrameId: null,
    timestamp: Date.now(),
    dataHistory: {
        time: [],
        current: [],
        u: [],
        x: []
    },
    maxHistoryPoints: 100
};

// ========== UI ELEMENTS ==========

const UI = {
    // Input fields
    xInput: document.getElementById('sim-x'),
    uInput: document.getElementById('sim-u'),
    dInput: document.getElementById('sim-d'),
    sInput: document.getElementById('sim-s'),
    modeInput: document.getElementById('sim-mode'),
    
    // Button
    startBtn: document.getElementById('sim-start-btn'),
    stopBtn: document.getElementById('sim-stop-btn'),
    
    // Display
    ammeterDisplay: document.getElementById('ammeter-display'),
    statusText: document.getElementById('status-text'),
    
    // Results
    resultSat: document.getElementById('result-sat'),
    resultEff: document.getElementById('result-eff'),
    resultRaw: document.getElementById('result-raw'),
    resultDisplayed: document.getElementById('result-displayed'),
    resultState: document.getElementById('result-state'),
    resultNoise: document.getElementById('result-noise'),
    
    // Advanced settings
    k1Coeff: document.getElementById('k1-coeff'),
    betaCoeff: document.getElementById('beta-coeff'),
    alphaCoeff: document.getElementById('alpha-coeff'),
    bgCurrent: document.getElementById('bg-current'),
    noiseLevel: document.getElementById('noise-level'),
    gammaFilter: document.getElementById('gamma-filter'),
    
    // Canvas
    chamberSVG: document.getElementById('chamber-svg'),
    graphIVsU: document.getElementById('graph-i-vs-u'),
    graphIVsX: document.getElementById('graph-i-vs-x'),
    graphRealtime: document.getElementById('graph-realtime')
};

// ========== CHAMBER VISUALIZATION ==========

/**
 * Ионжуулах камерын SVG визуализацийг үүсгэх
 */
function initializeChamber() {
    const svg = UI.chamberSVG;
    svg.innerHTML = '';
    
    // Background
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', '300');
    rect.setAttribute('height', '400');
    rect.setAttribute('fill', '#f8fafc');
    svg.appendChild(rect);
    
    // Gamma ray indicator
    const gammaGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    gammaGroup.id = 'gamma-rays';
    
    const gammaLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    gammaLabel.setAttribute('x', '10');
    gammaLabel.setAttribute('y', '25');
    gammaLabel.setAttribute('font-size', '12');
    gammaLabel.setAttribute('font-weight', 'bold');
    gammaLabel.setAttribute('fill', '#1e293b');
    gammaLabel.textContent = 'γ цацраг';
    gammaGroup.appendChild(gammaLabel);
    
    svg.appendChild(gammaGroup);
    
    // Электродын хүрээ
    const chamberFrame = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    chamberFrame.id = 'chamber-frame';
    
    // Дээд электрод (Anode)
    const topElectrode = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    topElectrode.setAttribute('x', '50');
    topElectrode.setAttribute('y', '60');
    topElectrode.setAttribute('width', '200');
    topElectrode.setAttribute('height', '10');
    topElectrode.setAttribute('fill', '#dc2626');
    topElectrode.setAttribute('stroke', '#7f1d1d');
    topElectrode.setAttribute('stroke-width', '2');
    chamberFrame.appendChild(topElectrode);
    
    // Дээд электрод label
    const topLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    topLabel.setAttribute('x', '150');
    topLabel.setAttribute('y', '40');
    topLabel.setAttribute('font-size', '12');
    topLabel.setAttribute('text-anchor', 'middle');
    topLabel.setAttribute('fill', '#7f1d1d');
    topLabel.textContent = '+';
    chamberFrame.appendChild(topLabel);
    
    // Газрын электрод (Cathode)
    const bottomElectrode = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bottomElectrode.setAttribute('x', '50');
    bottomElectrode.setAttribute('y', '330');
    bottomElectrode.setAttribute('width', '200');
    bottomElectrode.setAttribute('height', '10');
    bottomElectrode.setAttribute('fill', '#1e40af');
    bottomElectrode.setAttribute('stroke', '#1e3a8a');
    bottomElectrode.setAttribute('stroke-width', '2');
    chamberFrame.appendChild(bottomElectrode);
    
    // Газрын электрод label
    const bottomLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    bottomLabel.setAttribute('x', '150');
    bottomLabel.setAttribute('y', '365');
    bottomLabel.setAttribute('font-size', '12');
    bottomLabel.setAttribute('text-anchor', 'middle');
    bottomLabel.setAttribute('fill', '#1e3a8a');
    bottomLabel.textContent = '−';
    chamberFrame.appendChild(bottomLabel);
    
    // Электродын ирмэгүүд (chamber walls)
    const leftWall = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    leftWall.setAttribute('x1', '50');
    leftWall.setAttribute('y1', '70');
    leftWall.setAttribute('x2', '50');
    leftWall.setAttribute('y2', '330');
    leftWall.setAttribute('stroke', '#94a3b8');
    leftWall.setAttribute('stroke-width', '2');
    chamberFrame.appendChild(leftWall);
    
    const rightWall = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    rightWall.setAttribute('x1', '250');
    rightWall.setAttribute('y1', '70');
    rightWall.setAttribute('x2', '250');
    rightWall.setAttribute('y2', '330');
    rightWall.setAttribute('stroke', '#94a3b8');
    rightWall.setAttribute('stroke-width', '2');
    chamberFrame.appendChild(rightWall);
    
    svg.appendChild(chamberFrame);
    
    // Ион ба электронуудын хөдөлгөөний бүлэг
    const particlesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    particlesGroup.id = 'particles';
    svg.appendChild(particlesGroup);
}

/**
 * Камерт бөөмс үүсгэх animation
 * @param {number} count - үүсгэх бөөмсийн тоо
 */
function createParticles(count) {
    const particlesGroup = document.getElementById('particles');
    
    // Хуучин бөөмсийг арилгах
    particlesGroup.innerHTML = '';
    
    for (let i = 0; i < count; i++) {
        const isElectron = Math.random() > 0.5;
        
        // Бас тойргийн бөөм үүсгэх
        const particle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        particle.setAttribute('cx', 100 + Math.random() * 100);
        particle.setAttribute('cy', 100 + Math.random() * 200);
        particle.setAttribute('r', isElectron ? 2 : 3);
        particle.setAttribute('fill', isElectron ? '#06b6d4' : '#f59e0b');
        particle.setAttribute('opacity', '0.8');
        
        // Animation attributes
        const startVal = 100 + Math.random() * 100;
        const endVal = isElectron ? 250 : 50;
        const duration = 1500 + Math.random() * 500;
        
        particle.style.animation = `none`;
        particlesGroup.appendChild(particle);
        
        // Анимейшн хийх
        animateParticle(particle, startVal, endVal, duration, isElectron);
    }
}

/**
 * Бөөмсийн хөдөлгөөн анимействи
 */
function animateParticle(element, startX, endX, duration, isElectron) {
    const startTime = performance.now();
    const startY = parseFloat(element.getAttribute('cy'));
    
    function animate(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // X координат хөдөлөх
        const x = startX + (endX - startX) * progress;
        
        // Y координат буланга хөдөлөх (random)
        const yOffset = Math.sin(progress * Math.PI * 4) * 30;
        const y = startY + yOffset;
        
        element.setAttribute('cx', x);
        element.setAttribute('cy', y);
        element.setAttribute('opacity', 1 - progress);
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            element.remove();
        }
    }
    
    requestAnimationFrame(animate);
}

// ========== PHYSICS CALCULATIONS ==========

/**
 * Сатурацийн үр ашгийг тооцох
 * I_sat = k1 * X * S
 */
function calculateSaturationCurrent(X, S) {
    const k1 = parseFloat(UI.k1Coeff.value) || PHYSICS.k1;
    return k1 * Math.max(X, 0.1) * Math.max(S, 1);
}

/**
 * Цуглуулах үр ашгийг тооцох (Collection Efficiency)
 * eta = 1 / (1 + beta / U)
 */
function calculateCollectionEfficiency(U) {
    const beta = parseFloat(UI.betaCoeff.value) || PHYSICS.beta;
    const denom = 1 + (beta / Math.max(U, 1));
    return 1 / denom;
}

/**
 * Сатурацийн коэффициентийг тооцох
 * saturation_factor = 1 - exp(-alpha * U / d)
 */
function calculateSaturationFactor(U, d) {
    const alpha = parseFloat(UI.alphaCoeff.value) || PHYSICS.alpha;
    const exponent = (-alpha * Math.max(U, 0)) / Math.max(d, 0.1);
    return 1 - Math.exp(exponent);
}

/**
 * Шүүлтүүлсэн гүйдлийг тооцох (Low-pass filter)
 * displayed = displayed + gamma * (raw - displayed)
 */
function applyLowPassFilter(currentDisplayed, rawCurrent, gamma) {
    return currentDisplayed + gamma * (rawCurrent - currentDisplayed);
}

/**
 * Дуу чимээ нэмэх (Random noise)
 */
function addNoise(value, noisePercent) {
    const noise = (Math.random() - 0.5) * 2 * (noisePercent / 100);
    return value * (1 + noise);
}

/**
 * Бүрэн гүйдэлийн тооцоо
 * I = I_sat * collection_efficiency * saturation_factor + background + noise
 */
function calculateCurrent(X, U, d, S, mode) {
    const bgCurrent = parseFloat(UI.bgCurrent.value) || PHYSICS.backgroundCurrent;
    const noisePercent = parseFloat(UI.noiseLevel.value) || PHYSICS.noisePercent;
    const gamma = parseFloat(UI.gammaFilter.value) || PHYSICS.gamma;
    
    // Бүрэн гүйдэлийн утга
    const I_sat = calculateSaturationCurrent(X, S);
    const efficiency = calculateCollectionEfficiency(U);
    const satFactor = calculateSaturationFactor(U, d);
    
    // Дэвсэгч гүйдэл (raw current)
    let rawCurrent;
    
    if (mode === 'ideal') {
        // Ideal загвар: энгийн расчет
        rawCurrent = I_sat * efficiency * satFactor;
    } else {
        // Бодит төхөөрөмж загвар
        rawCurrent = I_sat * efficiency * satFactor + (bgCurrent / 1000000); // фонийг микроамперт хөрвүүлэх
    }
    
    // Дуу чимээ нэмэх
    const noisyCurrent = addNoise(rawCurrent, noisePercent);
    
    // Low-pass фильтр хэрэглэх
    const filtered = applyLowPassFilter(STATE.displayedCurrent, noisyCurrent, gamma);
    
    // Сатурацийн сүүлний цэг
    const clamped = Math.min(Math.max(filtered, 0), PHYSICS.maxCurrent);
    
    return {
        displayed: clamped,
        raw: Math.max(noisyCurrent, 0),
        saturation: satFactor,
        efficiency: efficiency,
        noisePercent: noisePercent
    };
}

// ========== STATE MANAGEMENT ==========

/**
 * Төлөвийн тайлбар өгөх
 */
function getStateDescription(U, I, satFactor) {
    if (U < 50) return '⚠️ Сул хүчдэл';
    if (satFactor > 0.9) return '✓ Сатурацийн бүс';
    if (I < 1) return '⚠️ Маш сул гүйдэл';
    return '✓ Тогтворжсан';
}

/**
 * Симуляцийн үр дүнг үзүүлэх
 */
function updateDisplay(X, U, d, S, mode) {
    const result = calculateCurrent(X, U, d, S, mode);
    STATE.displayedCurrent = result.displayed;
    STATE.rawCurrent = result.raw;
    
    // Ammeter дисплей
    UI.ammeterDisplay.textContent = result.displayed.toFixed(3);
    
    // Статус текст
    const stateDesc = getStateDescription(U, result.displayed, result.saturation);
    UI.statusText.textContent = stateDesc;
    
    // Үр дүнгийн хүснэгт
    UI.resultSat.textContent = (result.saturation * 100).toFixed(1) + '%';
    UI.resultEff.textContent = (result.efficiency * 100).toFixed(1) + '%';
    UI.resultRaw.textContent = result.raw.toFixed(4) + ' μA';
    UI.resultDisplayed.textContent = result.displayed.toFixed(4) + ' μA';
    UI.resultState.textContent = stateDesc;
    UI.resultNoise.textContent = result.noisePercent.toFixed(2) + '%';
    
    // История нэмэх
    if (STATE.dataHistory.time.length < STATE.maxHistoryPoints) {
        STATE.dataHistory.time.push((Date.now() - STATE.timestamp) / 1000);
        STATE.dataHistory.current.push(result.displayed);
        STATE.dataHistory.u.push(U);
        STATE.dataHistory.x.push(X);
    } else {
        STATE.dataHistory.time.shift();
        STATE.dataHistory.current.shift();
        STATE.dataHistory.u.shift();
        STATE.dataHistory.x.shift();
        
        STATE.dataHistory.time.push((Date.now() - STATE.timestamp) / 1000);
        STATE.dataHistory.current.push(result.displayed);
        STATE.dataHistory.u.push(U);
        STATE.dataHistory.x.push(X);
    }
    
    // Бөөмс үүсгэх
    const particleCount = Math.min(Math.floor(X / 20), 20);
    if (STATE.isRunning) {
        createParticles(particleCount);
    }
}

/**
 * Симуляцийн давтамж
 */
function simulationLoop() {
    if (!STATE.isRunning) return;
    
    const X = parseFloat(UI.xInput.value) || 0;
    const U = parseFloat(UI.uInput.value) || 0;
    const d = parseFloat(UI.dInput.value) || 1;
    const S = parseFloat(UI.sInput.value) || 50;
    const mode = UI.modeInput.value;
    
    updateDisplay(X, U, d, S, mode);
    
    STATE.animationFrameId = requestAnimationFrame(simulationLoop);
}

// ========== UI CONTROL FUNCTIONS ==========

/**
 * Симуляц эхлүүлэх
 */
function startSimulation() {
    STATE.isRunning = true;
    STATE.timestamp = Date.now();
    STATE.dataHistory = { time: [], current: [], u: [], x: [] };
    
    UI.startBtn.disabled = true;
    UI.stopBtn.disabled = false;
    UI.xInput.disabled = true;
    UI.uInput.disabled = true;
    UI.dInput.disabled = true;
    UI.sInput.disabled = true;
    UI.modeInput.disabled = true;
    
    simulationLoop();
}

/**
 * Симуляц зогсоох
 */
function stopSimulation() {
    STATE.isRunning = false;
    
    if (STATE.animationFrameId) {
        cancelAnimationFrame(STATE.animationFrameId);
    }
    
    UI.startBtn.disabled = false;
    UI.stopBtn.disabled = true;
    UI.xInput.disabled = false;
    UI.uInput.disabled = false;
    UI.dInput.disabled = false;
    UI.sInput.disabled = false;
    UI.modeInput.disabled = false;
    
    UI.statusText.textContent = 'Зогсоосон';
}

/**
 * Симуляц дахин тохируулах
 */
function resetSimulation() {
    stopSimulation();
    
    STATE.displayedCurrent = 0;
    STATE.rawCurrent = 0;
    STATE.dataHistory = { time: [], current: [], u: [], x: [] };
    
    UI.ammeterDisplay.textContent = '0.00';
    UI.statusText.textContent = 'Хүлээж байна...';
    UI.resultSat.textContent = '0.00%';
    UI.resultEff.textContent = '0.00%';
    UI.resultRaw.textContent = '0.00 μA';
    UI.resultDisplayed.textContent = '0.00 μA';
    UI.resultState.textContent = 'Идэвхгүй';
    UI.resultNoise.textContent = '0.00%';
    
    initializeChamber();
}

/**
 * Advanced settings эргүүлэх
 */
function toggleAdvancedSettings() {
    const panel = document.getElementById('advanced-settings-panel');
    const isHidden = panel.hasAttribute('hidden');
    
    if (isHidden) {
        panel.removeAttribute('hidden');
    } else {
        panel.setAttribute('hidden', '');
    }
}

/**
 * Advanced settings хэрэглэх
 */
function applyAdvancedSettings() {
    // Коэффициентүүд аль хэдийн input-оос унших муж байгаа
    toggleAdvancedSettings();
}

// ========== CHARTING WITH CHART.JS ==========

let charts = {
    iVsU: null,
    iVsX: null,
    realtime: null
};

/**
 * I vs U график зурах
 */
function drawGraphIVsU() {
    const ctx = UI.graphIVsU.getContext('2d');
    
    const X = parseFloat(UI.xInput.value) || 100;
    const d = parseFloat(UI.dInput.value) || 1;
    const S = parseFloat(UI.sInput.value) || 50;
    const mode = UI.modeInput.value;
    
    const uValues = [];
    const iValues = [];
    
    for (let u = 10; u <= 700; u += 50) {
        uValues.push(u);
        const result = calculateCurrent(X, u, d, S, mode);
        iValues.push(result.displayed);
    }
    
    if (charts.iVsU) {
        charts.iVsU.destroy();
    }
    
    charts.iVsU = new Chart(ctx, {
        type: 'line',
        data: {
            labels: uValues,
            datasets: [{
                label: 'I (μA)',
                data: iValues,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#2563eb',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: true }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Хүчдэл U (В)' }
                },
                y: {
                    title: { display: true, text: 'Гүйдэл I (μA)' },
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * I vs X график зурах
 */
function drawGraphIVsX() {
    const ctx = UI.graphIVsX.getContext('2d');
    
    const U = parseFloat(UI.uInput.value) || 200;
    const d = parseFloat(UI.dInput.value) || 1;
    const S = parseFloat(UI.sInput.value) || 50;
    const mode = UI.modeInput.value;
    
    const xValues = [];
    const iValues = [];
    
    for (let x = 0; x <= 1000; x += 100) {
        xValues.push(x);
        const result = calculateCurrent(x, U, d, S, mode);
        iValues.push(result.displayed);
    }
    
    if (charts.iVsX) {
        charts.iVsX.destroy();
    }
    
    charts.iVsX = new Chart(ctx, {
        type: 'line',
        data: {
            labels: xValues,
            datasets: [{
                label: 'I (μA)',
                data: iValues,
                borderColor: '#06b6d4',
                backgroundColor: 'rgba(6, 182, 212, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#06b6d4',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: true }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Шарсан тун X (мкР/цаг)' }
                },
                y: {
                    title: { display: true, text: 'Гүйдэл I (μA)' },
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * Real-time график зурах
 */
function drawGraphRealtime() {
    const ctx = UI.graphRealtime.getContext('2d');
    
    if (charts.realtime) {
        charts.realtime.destroy();
    }
    
    const maxPoints = 50;
    const time = STATE.dataHistory.time.slice(-maxPoints);
    const current = STATE.dataHistory.current.slice(-maxPoints);
    
    charts.realtime = new Chart(ctx, {
        type: 'line',
        data: {
            labels: time.map(t => t.toFixed(1)),
            datasets: [{
                label: 'Real-time гүйдэл (μA)',
                data: current,
                borderColor: '#f59e0b',
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                tension: 0.3,
                fill: true,
                pointRadius: 3,
                pointBackgroundColor: '#f59e0b',
                pointBorderColor: '#fff',
                pointBorderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: true }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Үе (сек)' }
                },
                y: {
                    title: { display: true, text: 'Гүйдэл I (μA)' },
                    beginAtZero: true,
                    max: PHYSICS.maxCurrent
                }
            }
        }
    });
}

/**
 * Бүх графикыг зурах
 */
function drawSimulationGraphs() {
    drawGraphIVsU();
    drawGraphIVsX();
    if (STATE.dataHistory.current.length > 0) {
        drawGraphRealtime();
    }
}

// ========== INITIALIZATION ==========

/**
 * Элемэнтүүтэй холбогдох event listeners
 */
function initEventListeners() {
    // Input үйлийн үед live update хийх (идэвхгүй үед)
    UI.xInput.addEventListener('change', () => {
        if (!STATE.isRunning) {
            const X = parseFloat(UI.xInput.value) || 0;
            const U = parseFloat(UI.uInput.value) || 0;
            const d = parseFloat(UI.dInput.value) || 1;
            const S = parseFloat(UI.sInput.value) || 50;
            const mode = UI.modeInput.value;
            updateDisplay(X, U, d, S, mode);
        }
    });
    
    UI.uInput.addEventListener('change', () => {
        if (!STATE.isRunning) {
            const X = parseFloat(UI.xInput.value) || 0;
            const U = parseFloat(UI.uInput.value) || 0;
            const d = parseFloat(UI.dInput.value) || 1;
            const S = parseFloat(UI.sInput.value) || 50;
            const mode = UI.modeInput.value;
            updateDisplay(X, U, d, S, mode);
        }
    });
    
    UI.dInput.addEventListener('change', () => {
        if (!STATE.isRunning) {
            const X = parseFloat(UI.xInput.value) || 0;
            const U = parseFloat(UI.uInput.value) || 0;
            const d = parseFloat(UI.dInput.value) || 1;
            const S = parseFloat(UI.sInput.value) || 50;
            const mode = UI.modeInput.value;
            updateDisplay(X, U, d, S, mode);
        }
    });
    
    UI.sInput.addEventListener('change', () => {
        if (!STATE.isRunning) {
            const X = parseFloat(UI.xInput.value) || 0;
            const U = parseFloat(UI.uInput.value) || 0;
            const d = parseFloat(UI.dInput.value) || 1;
            const S = parseFloat(UI.sInput.value) || 50;
            const mode = UI.modeInput.value;
            updateDisplay(X, U, d, S, mode);
        }
    });
    
    UI.modeInput.addEventListener('change', () => {
        if (!STATE.isRunning) {
            const X = parseFloat(UI.xInput.value) || 0;
            const U = parseFloat(UI.uInput.value) || 0;
            const d = parseFloat(UI.dInput.value) || 1;
            const S = parseFloat(UI.sInput.value) || 50;
            const mode = UI.modeInput.value;
            updateDisplay(X, U, d, S, mode);
        }
    });
}

/**
 * Page ачаалалтай хамт инициализ хийх
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('Simulation script loaded');
    
    initializeChamber();
    initEventListeners();
    
    // Default утгауудыг харуулах
    const X = parseFloat(UI.xInput.value) || 0;
    const U = parseFloat(UI.uInput.value) || 0;
    const d = parseFloat(UI.dInput.value) || 1;
    const S = parseFloat(UI.sInput.value) || 50;
    const mode = UI.modeInput.value;
    updateDisplay(X, U, d, S, mode);
});
