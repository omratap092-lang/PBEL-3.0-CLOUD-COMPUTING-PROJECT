// App state
const state = {
    age: 30,
    goal: "Wealth Accumulation",
    riskTolerance: "moderate",
    initialDeposit: 10000,
    monthlySaving: 500,
    horizon: 15,
    allocation: {},
    projection: {},
    chatHistory: [],
    geminiApiKey: ""
};

// Chart instances
let allocationChart = null;
let projectionChart = null;

// Element Selectors
const ageInput = document.getElementById("ageInput");
const ageDisplay = document.getElementById("ageDisplay");
const goalInput = document.getElementById("goalInput");
const depositInput = document.getElementById("depositInput");
const savingsInput = document.getElementById("savingsInput");
const horizonInput = document.getElementById("horizonInput");
const horizonDisplay = document.getElementById("horizonDisplay");

// Risk Radio Buttons
const riskRadios = document.getElementsByName("riskTolerance");

// Allocation detail container
const allocationDetails = document.getElementById("allocationDetails");

// Stats Displays
const statOpt = document.getElementById("statOpt");
const statMed = document.getElementById("statMed");
const statPes = document.getElementById("statPes");

// Chat selectors
const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendChatBtn = document.getElementById("sendChatBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const quickPromptBtns = document.querySelectorAll(".qp-btn");
const statusIndicator = document.querySelector(".status-indicator");

// Rebalancer selectors
const calculateRebalanceBtn = document.getElementById("calculateRebalanceBtn");
const rebalanceResults = document.getElementById("rebalanceResults");
const curStocksInput = document.getElementById("curStocks");
const curBondsInput = document.getElementById("curBonds");
const curREInput = document.getElementById("curRE");
const curCryptoInput = document.getElementById("curCrypto");
const curCashInput = document.getElementById("curCash");

// Settings Modal Selectors
const openSettingsBtn = document.getElementById("openSettingsBtn");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const cancelSettingsBtn = document.getElementById("cancelSettingsBtn");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const settingsModal = document.getElementById("settingsModal");
const apiKeyInput = document.getElementById("apiKeyInput");
const toggleApiVisibleBtn = document.getElementById("toggleApiVisibleBtn");
const eyeIcon = document.getElementById("eyeIcon");

// Colors Mapping for Charts
const ASSET_COLORS = {
    "Stocks": "#06b6d4",
    "Bonds": "#3b82f6",
    "Real Estate": "#a855f7",
    "Crypto": "#f59e0b",
    "Cash/Gold": "#10b981"
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();
    loadSettings();
    addEventListeners();
    updateUIFromInputs();
    triggerFullRecalculation();
    startTickerTapeFluctuations();
});

// Load Settings from LocalStorage
function loadSettings() {
    const savedKey = localStorage.getItem("aura_gemini_api_key");
    if (savedKey) {
        state.geminiApiKey = savedKey;
        apiKeyInput.value = savedKey;
        statusIndicator.classList.remove("offline");
        statusIndicator.classList.add("online");
        statusIndicator.textContent = "Gemini Active";
    } else {
        state.geminiApiKey = "";
        apiKeyInput.value = "";
        statusIndicator.classList.remove("online");
        statusIndicator.classList.add("offline");
        statusIndicator.textContent = "Gemini Offline";
    }
}

// Attach listeners
function addEventListeners() {
    // Sliders
    ageInput.addEventListener("input", (e) => {
        state.age = parseInt(e.target.value);
        ageDisplay.textContent = `${state.age} y/o`;
        triggerFullRecalculation();
    });

    horizonInput.addEventListener("input", (e) => {
        state.horizon = parseInt(e.target.value);
        horizonDisplay.textContent = `${state.horizon} Years`;
        fetchProjection();
    });

    // Inputs
    goalInput.addEventListener("change", (e) => {
        state.goal = e.target.value;
        triggerFullRecalculation();
    });

    depositInput.addEventListener("change", (e) => {
        let val = parseFloat(e.target.value);
        if (isNaN(val) || val < 1000) val = 1000;
        e.target.value = val;
        state.initialDeposit = val;
        fetchProjection();
    });

    savingsInput.addEventListener("change", (e) => {
        let val = parseFloat(e.target.value);
        if (isNaN(val) || val < 0) val = 0;
        e.target.value = val;
        state.monthlySaving = val;
        fetchProjection();
    });

    // Risk
    riskRadios.forEach(radio => {
        radio.addEventListener("change", (e) => {
            if (e.target.checked) {
                state.riskTolerance = e.target.value;
                triggerFullRecalculation();
            }
        });
    });

    // Rebalance trigger
    calculateRebalanceBtn.addEventListener("click", runRebalanceCalculation);

    // Chat events
    sendChatBtn.addEventListener("click", sendChatMessage);
    chatInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") sendChatMessage();
    });

    clearChatBtn.addEventListener("click", () => {
        chatMessages.innerHTML = `
            <div class="message system-message">
                <p>👋 Conversation cleared. Ask me anything about your custom allocation or investment paths!</p>
            </div>
        `;
        state.chatHistory = [];
    });

    // Quick Prompts
    quickPromptBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            chatInput.value = btn.textContent;
            sendChatMessage();
        });
    });

    // Settings Modal
    openSettingsBtn.addEventListener("click", () => settingsModal.classList.remove("hidden"));
    closeSettingsBtn.addEventListener("click", () => settingsModal.classList.add("hidden"));
    cancelSettingsBtn.addEventListener("click", () => {
        localStorage.removeItem("aura_gemini_api_key");
        loadSettings();
        settingsModal.classList.add("hidden");
    });
    saveSettingsBtn.addEventListener("click", () => {
        const key = apiKeyInput.value.trim();
        if (key) {
            localStorage.setItem("aura_gemini_api_key", key);
        } else {
            localStorage.removeItem("aura_gemini_api_key");
        }
        loadSettings();
        settingsModal.classList.add("hidden");
    });

    toggleApiVisibleBtn.addEventListener("click", () => {
        if (apiKeyInput.type === "password") {
            apiKeyInput.type = "text";
            eyeIcon.setAttribute("data-lucide", "eye-off");
        } else {
            apiKeyInput.type = "password";
            eyeIcon.setAttribute("data-lucide", "eye");
        }
        lucide.createIcons();
    });
}

function updateUIFromInputs() {
    state.age = parseInt(ageInput.value);
    ageDisplay.textContent = `${state.age} y/o`;
    
    state.horizon = parseInt(horizonInput.value);
    horizonDisplay.textContent = `${state.horizon} Years`;
    
    state.goal = goalInput.value;
    state.initialDeposit = parseFloat(depositInput.value);
    state.monthlySaving = parseFloat(savingsInput.value);
    
    riskRadios.forEach(radio => {
        if (radio.checked) state.riskTolerance = radio.value;
    });
}

function triggerFullRecalculation() {
    fetchRecommendation();
}

// API: Fetch recommended portfolio
async function fetchRecommendation() {
    try {
        const response = await fetch("http://127.0.0.1:8000/api/portfolio/recommend", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                age: state.age,
                risk_tolerance: state.riskTolerance,
                goal: state.goal
            })
        });
        
        if (!response.ok) throw new Error("Recommendation failed");
        
        const data = await response.json();
        state.allocation = data.allocation;
        
        renderAllocationDetails();
        updateAllocationChart();
        
        // Follow up with projections
        fetchProjection();
    } catch (err) {
        console.error("Error fetching recommendation:", err);
    }
}

// API: Fetch projections
async function fetchProjection() {
    try {
        const response = await fetch("http://127.0.0.1:8000/api/portfolio/project", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                initial_deposit: state.initialDeposit,
                monthly_saving: state.monthlySaving,
                years: state.horizon,
                allocation: state.allocation
            })
        });
        
        if (!response.ok) throw new Error("Projection failed");
        
        const data = await response.json();
        state.projection = data;
        
        updateProjectionChart();
        updateStatBoxes();
    } catch (err) {
        console.error("Error fetching projection:", err);
    }
}

// Render Asset Allocation detail elements
function renderAllocationDetails() {
    allocationDetails.innerHTML = "";
    
    const assetClasses = Object.keys(state.allocation);
    assetClasses.forEach(asset => {
        const weight = state.allocation[asset];
        
        let borderClass = "";
        if (asset === "Stocks") borderClass = "stocks-border";
        else if (asset === "Bonds") borderClass = "bonds-border";
        else if (asset === "Real Estate") borderClass = "re-border";
        else if (asset === "Crypto") borderClass = "crypto-border";
        else if (asset === "Cash/Gold") borderClass = "cash-border";
        
        const detailRow = document.createElement("div");
        detailRow.className = `alloc-item ${borderClass}`;
        detailRow.innerHTML = `
            <div class="alloc-label-container">
                <span class="alloc-dot"></span>
                <span>${asset}</span>
            </div>
            <span class="alloc-val">${weight}%</span>
        `;
        allocationDetails.appendChild(detailRow);
    });
}

// Chart.js rendering for Doughnut Chart
function updateAllocationChart() {
    const ctx = document.getElementById("allocationChart").getContext("2d");
    const labels = Object.keys(state.allocation);
    const data = Object.values(state.allocation);
    const backgroundColors = labels.map(label => ASSET_COLORS[label]);
    
    if (allocationChart) {
        allocationChart.data.labels = labels;
        allocationChart.data.datasets[0].data = data;
        allocationChart.data.datasets[0].backgroundColor = backgroundColors;
        allocationChart.update();
        return;
    }
    
    allocationChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            cutout: "70%",
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context) => ` ${context.label}: ${context.raw}%`
                    },
                    backgroundColor: "rgba(11, 16, 31, 0.95)",
                    titleFont: { family: "Outfit" },
                    bodyFont: { family: "Outfit" },
                    borderColor: "rgba(255, 255, 255, 0.08)",
                    borderWidth: 1
                }
            },
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

// Chart.js rendering for Projection Line Chart (with custom gradients)
function updateProjectionChart() {
    const canvas = document.getElementById("projectionChart");
    const ctx = canvas.getContext("2d");
    
    const years = state.projection.years;
    const p10 = state.projection.p10;
    const p50 = state.projection.p50;
    const p90 = state.projection.p90;
    
    // Create futuristic neon gradients
    const gradP90 = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradP90.addColorStop(0, "rgba(16, 185, 129, 0.25)");
    gradP90.addColorStop(1, "rgba(16, 185, 129, 0)");
    
    const gradP50 = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradP50.addColorStop(0, "rgba(6, 182, 212, 0.2)");
    gradP50.addColorStop(1, "rgba(6, 182, 212, 0)");

    const gradP10 = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradP10.addColorStop(0, "rgba(168, 85, 247, 0.15)");
    gradP10.addColorStop(1, "rgba(168, 85, 247, 0)");

    if (projectionChart) {
        projectionChart.data.labels = years.map(y => `Yr ${y}`);
        projectionChart.data.datasets[0].data = p90;
        projectionChart.data.datasets[0].backgroundColor = gradP90;
        projectionChart.data.datasets[1].data = p50;
        projectionChart.data.datasets[1].backgroundColor = gradP50;
        projectionChart.data.datasets[2].data = p10;
        projectionChart.data.datasets[2].backgroundColor = gradP10;
        projectionChart.update();
        return;
    }
    
    projectionChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: years.map(y => `Yr ${y}`),
            datasets: [
                {
                    label: "Optimistic (90th%)",
                    data: p90,
                    borderColor: "#10b981",
                    borderWidth: 2,
                    backgroundColor: gradP90,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 4
                },
                {
                    label: "Median (50th%)",
                    data: p50,
                    borderColor: "#06b6d4",
                    borderWidth: 2,
                    backgroundColor: gradP50,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 4
                },
                {
                    label: "Conservative (10th%)",
                    data: p10,
                    borderColor: "#a855f7",
                    borderWidth: 2,
                    backgroundColor: gradP10,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 4
                }
            ]
        },
        options: {
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: "index",
                    intersect: false,
                    backgroundColor: "rgba(11, 16, 31, 0.95)",
                    titleFont: { family: "Outfit" },
                    bodyFont: { family: "Outfit" },
                    borderColor: "rgba(255, 255, 255, 0.08)",
                    borderWidth: 1,
                    callbacks: {
                        label: (context) => ` ${context.dataset.label}: $${context.raw.toLocaleString()}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: "rgba(255, 255, 255, 0.03)" },
                    ticks: { color: "#6b7280", font: { family: "Outfit", size: 10 } }
                },
                y: {
                    grid: { color: "rgba(255, 255, 255, 0.03)" },
                    ticks: { 
                        color: "#6b7280", 
                        font: { family: "Outfit", size: 10 },
                        callback: (value) => `$${value >= 1e6 ? (value/1e6).toFixed(1) + 'M' : value >= 1e3 ? (value/1e3).toFixed(0) + 'K' : value}`
                    }
                }
            },
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

// Update final statistics summary boxes
function updateStatBoxes() {
    if (!state.projection.p90) return;
    
    const p90 = state.projection.p90;
    const p50 = state.projection.p50;
    const p10 = state.projection.p10;
    
    statOpt.textContent = `$${p90[p90.length - 1].toLocaleString()}`;
    statMed.textContent = `$${p50[p50.length - 1].toLocaleString()}`;
    statPes.textContent = `$${p10[p10.length - 1].toLocaleString()}`;
}

// Run Smart Rebalancing Calculation via API
async function runRebalanceCalculation() {
    const current = {
        "Stocks": parseFloat(curStocksInput.value) || 0,
        "Bonds": parseFloat(curBondsInput.value) || 0,
        "Real Estate": parseFloat(curREInput.value) || 0,
        "Crypto": parseFloat(curCryptoInput.value) || 0,
        "Cash/Gold": parseFloat(curCashInput.value) || 0
    };
    
    const totalCurrent = Object.values(current).reduce((a, b) => a + b, 0);
    if (totalCurrent <= 0) {
        alert("Please enter current holdings values greater than $0 to calculate rebalancing.");
        return;
    }
    
    try {
        const response = await fetch("http://127.0.0.1:8000/api/portfolio/project", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                current_holdings: current,
                target_allocation: state.allocation
            })
        });
        
        if (!response.ok) throw new Error("Rebalance failed");
        
        const data = await response.json();
        renderRebalanceOutput(data);
    } catch (err) {
        console.error("Rebalance API Error:", err);
    }
}

// Render rebalancing details
function renderRebalanceOutput(data) {
    rebalanceResults.classList.remove("hidden");
    
    let html = `<h3 class="rebal-res-title">Adjustment Summary</h3>`;
    html += `<div class="rebal-res-list">`;
    
    Object.keys(data).forEach(asset => {
        const item = data[asset];
        const trade = item.trade;
        
        let actionText = "";
        let actionClass = "hold";
        
        if (trade > 5.0) {
            actionText = `Buy $${trade.toLocaleString()}`;
            actionClass = "buy";
        } else if (trade < -5.0) {
            actionText = `Sell $${Math.abs(trade).toLocaleString()}`;
            actionClass = "sell";
        } else {
            actionText = "Balanced";
            actionClass = "hold";
        }
        
        html += `
            <div class="rebal-res-item">
                <span><strong>${asset}</strong> (${item.current_pct}% &rarr; ${item.target_pct}%)</span>
                <span class="trade-action ${actionClass}">${actionText}</span>
            </div>
        `;
    });
    
    html += `</div>`;
    rebalanceResults.innerHTML = html;
}

// AI Advisor chat communication handler
async function sendChatMessage() {
    const text = chatInput.value.trim();
    if (!text) return;
    
    // Clear input
    chatInput.value = "";
    
    // Append user message
    appendMessage("user", text);
    
    // Save to history
    state.chatHistory.push({ role: "user", content: text });
    
    // Create bot loading typing indicator
    const typingId = appendTypingIndicator();
    
    try {
        const headers = { "Content-Type": "application/json" };
        if (state.geminiApiKey) {
            headers["X-Gemini-API-Key"] = state.geminiApiKey;
        }
        
        const response = await fetch("/api/advisor/chat", {
            method: "POST",
            headers: headers,
            body: JSON.stringify({
                message: text,
                chat_history: state.chatHistory,
                profile: {
                    age: state.age,
                    goal: state.goal,
                    risk_tolerance: state.riskTolerance,
                    initial_deposit: state.initialDeposit,
                    monthly_saving: state.monthlySaving,
                    years: state.horizon,
                    allocation: state.allocation
                },
                projection: state.projection
            })
        });
        
        // Remove typing indicator
        removeTypingIndicator(typingId);
        
        if (!response.ok) throw new Error("Advisor response failed");
        
        const data = await response.json();
        appendMessage("bot", data.reply);
        state.chatHistory.push({ role: "bot", content: data.reply });
        
    } catch (err) {
        removeTypingIndicator(typingId);
        appendMessage("bot", "⚠️ Sorry, I had trouble generating a response. Please check your network connection or API Key configuration.");
        console.error("Advisor Chat Error:", err);
    }
}

// Append message directly to chat DOM
function appendMessage(role, text) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${role}-message`;
    
    // Convert basic markdown tags to HTML (bold/headers/lists)
    let formattedText = text
        .replace(/### (.*)/g, "<h3>$1</h3>")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/\n\n/g, "</p><p>")
        .replace(/- (.*)/g, "<li>$1</li>");
        
    // Wrap lists in ul/ol if necessary
    if (formattedText.includes("<li>")) {
        // Simple regex split to wrap consecutive list items
        formattedText = formattedText.replace(/(<li>.*?<\/li>)/gs, "<ul>$1</ul>");
        // Fix multiple adjacent lists
        formattedText = formattedText.replace(/<\/ul>\s*<ul>/g, "");
    }
        
    msgDiv.innerHTML = `<p>${formattedText}</p>`;
    chatMessages.appendChild(msgDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendTypingIndicator() {
    const id = "typing_" + Date.now();
    const typingDiv = document.createElement("div");
    typingDiv.id = id;
    typingDiv.className = "typing-indicator";
    typingDiv.innerHTML = `
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
    `;
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
}

function removeTypingIndicator(id) {
    const element = document.getElementById(id);
    if (element) element.remove();
}

// Introduce real-time fluctuations for marquee ticker tape
function startTickerTapeFluctuations() {
    const tickers = [
        { id: "sp500", name: "S&P 500", base: 5420.50, volatility: 0.0003 },
        { id: "nasdaq", name: "NASDAQ", base: 18650.25, volatility: 0.0004 },
        { id: "btc", name: "BTC/USD", base: 68450.00, volatility: 0.0015 },
        { id: "gold", name: "GOLD", base: 2342.10, volatility: 0.0002 },
        { id: "bond", name: "US 10Y BOND", base: 4.215, volatility: 0.0005, isYield: true }
    ];
    
    // Draw initial track values
    const tickerTrack = document.getElementById("tickerTrack");
    
    function drawTickers() {
        let html = "";
        // Duplicate tickers list to simulate seamless scrolling looping tape
        const doubledList = [...tickers, ...tickers];
        
        doubledList.forEach(t => {
            const displayVal = t.isYield ? `${t.base.toFixed(3)}%` : t.base.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const change = (Math.random() * 2 - 0.98) * 0.5; // slight positive bias
            const isPos = change >= 0;
            const changeText = `${isPos ? '+' : ''}${change.toFixed(2)}%`;
            
            html += `
                <div class="ticker-item">
                    <span class="ticker-sym">${t.name}</span>
                    <span class="ticker-val">${displayVal}</span>
                    <span class="ticker-chg ${isPos ? 'pos' : 'neg'}">${changeText}</span>
                </div>
            `;
        });
        
        tickerTrack.innerHTML = html;
    }
    
    // Redraw with small randomized adjustments every 4 seconds
    setInterval(() => {
        tickers.forEach(t => {
            const dev = (Math.random() * 2 - 1) * t.volatility * t.base;
            t.base += dev;
            if (t.base < 0) t.base = 0;
        });
        drawTickers();
    }, 4000);
    
    drawTickers();
}
