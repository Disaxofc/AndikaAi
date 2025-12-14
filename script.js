// CONFIGURATION & STATE
const pages = ['home', 'login', 'dashboard', 'ai-image', 'ai-homework', 'ai-checker', 'profile'];
let user = JSON.parse(localStorage.getItem('user')) || null;
let historyData = JSON.parse(localStorage.getItem('history')) || [];

// --- INITIALIZATION ---
function init() {
    updateNav();
    if (user) showPage('dashboard');
    else showPage('home');
    renderHistory();
}

// --- NAVIGATION SYSTEM ---
function showPage(pageId) {
    pages.forEach(p => document.getElementById(`page-${p}`).classList.add('d-none'));
    const target = document.getElementById(`page-${pageId}`);
    if(target) target.classList.remove('d-none');
    
    if (pageId === 'home') updateHome();
    if (pageId === 'profile') renderProfile();
    window.scrollTo(0, 0);
}

function updateNav() {
    const nav = document.getElementById('navLinks');
    if (user) {
        nav.innerHTML = `
            <li class="nav-item"><a class="nav-link" href="#" onclick="showPage('dashboard')">DASHBOARD</a></li>
            <li class="nav-item"><a class="nav-link" href="#" onclick="showPage('profile')">PROFIL (${user.name.toUpperCase()})</a></li>
            <li class="nav-item"><a class="nav-link text-danger" href="#" onclick="logout()">LOGOUT</a></li>
        `;
    } else {
        nav.innerHTML = `
            <li class="nav-item"><a class="nav-link btn btn-sm btn-primary px-4 text-white" href="#" onclick="showPage('login')">LOGIN SYSTEM</a></li>
        `;
    }
}

function updateHome() {
    const btnArea = document.getElementById('home-buttons');
    if (user) {
        btnArea.innerHTML = `<button onclick="showPage('dashboard')" class="btn btn-success btn-lg px-5 shadow">BUKA DASHBOARD</button>`;
    } else {
        btnArea.innerHTML = `<button onclick="showPage('login')" class="btn btn-primary btn-lg px-5 shadow">MULAI AKSES</button>`;
    }
}

// --- AUTHENTICATION ---
function handleLogin(e) {
    e.preventDefault();
    const name = document.getElementById('loginName').value;
    const email = document.getElementById('loginEmail').value;
    user = { name, email };
    localStorage.setItem('user', JSON.stringify(user));
    updateNav();
    showPage('dashboard');
}

function logout() {
    if(confirm('Yakin ingin logout dari sistem?')) {
        user = null;
        localStorage.removeItem('user');
        updateNav();
        showPage('home');
    }
}

// --- HISTORY & PROFILE ---
function saveHistory(type, input) {
    const newItem = { type, input, date: new Date().toLocaleDateString() };
    historyData.unshift(newItem);
    if(historyData.length > 20) historyData.pop(); // Max 20 history
    localStorage.setItem('history', JSON.stringify(historyData));
}

function renderProfile() {
    document.getElementById('profileName').innerText = user.name;
    document.getElementById('profileEmail').innerText = user.email;
    renderHistory();
}

function renderHistory() {
    const list = document.getElementById('historyList');
    if (historyData.length === 0) {
        list.innerHTML = '<li class="list-group-item text-center text-muted">Belum ada data aktivitas.</li>';
        return;
    }
    list.innerHTML = historyData.map(h => `
        <li class="list-group-item">
            <div class="d-flex justify-content-between">
                <strong class="text-info">${h.type}</strong>
                <small class="text-secondary">${h.date}</small>
            </div>
            <p class="mb-0 small text-light text-truncate">${h.input}</p>
        </li>
    `).join('');
}

// --- AI ENGINE (POLLINATIONS) ---
async function fetchAI(prompt, system = "") {
    try {
        const fullPrompt = `${system}\n\nUser: ${prompt}`;
        const url = `https://text.pollinations.ai/${encodeURIComponent(fullPrompt)}`;
        const res = await fetch(url);
        if(!res.ok) throw new Error("Server sibuk");
        return await res.text();
    } catch (e) {
        return "Maaf, sistem AI sedang sibuk/down. Coba lagi nanti.";
    }
}

// 1. Image Gen
async function generateImage(e) {
    e.preventDefault();
    const btn = document.getElementById('btnImg');
    const prompt = document.getElementById('imgPrompt').value;
    const style = document.getElementById('imgStyle').value;
    
    if(!prompt) return alert("Isi deskripsi gambar dulu!");
    
    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>RENDERING...';
    
    const finalPrompt = `${prompt}, ${style} style, 8k resolution, highly detailed`;
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt)}?nologo=true`;
    
    const img = new Image();
    img.src = url;
    img.onload = () => {
        document.getElementById('resImg').classList.remove('d-none');
        document.getElementById('outputImg').src = url;
        document.getElementById('dlImg').href = url;
        btn.disabled = false; btn.innerText = "GENERATE SEKARANG";
        saveHistory('Image Gen', prompt);
    };
    img.onerror = () => {
        alert("Gagal memuat gambar.");
        btn.disabled = false; btn.innerText = "GENERATE SEKARANG";
    }
}

// 2. Homework
async function solveHomework(e) {
    e.preventDefault();
    const btn = document.getElementById('btnHw');
    const q = document.getElementById('hwQuestion').value;
    const lvl = document.getElementById('hwLevel').value;
    
    if(!q) return alert("Isi soalnya dulu!");
    
    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>ANALISIS SOAL...';
    
    const system = `Kamu adalah guru privat profesional tingkat ${lvl}. Jawablah soal ini dengan Bahasa Indonesia yang jelas, langkah demi langkah, dan akurat.`;
    const answer = await fetchAI(q, system);
    
    const resBox = document.getElementById('resHw');
    resBox.classList.remove('d-none');
    resBox.innerText = answer;
    
    btn.disabled = false; btn.innerText = "PROSES JAWABAN";
    saveHistory('Tugas', q);
}

// 3. AI Checker
async function checkText(e) {
    e.preventDefault();
    const btn = document.getElementById('btnCheck');
    const text = document.getElementById('checkInput').value;
    
    if(!text) return alert("Paste teks dulu!");
    
    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>SCANNING...';
    
    const system = `Analisis teks berikut. Tentukan apakah ini ditulis oleh AI atau Manusia. Berikan persentase (Contoh: AI 80% - Human 20%) dan alasan singkatnya.`;
    const result = await fetchAI(text, system);
    
    const resBox = document.getElementById('resCheck');
    resBox.classList.remove('d-none');
    resBox.innerText = result;
    
    btn.disabled = false; btn.innerText = "ANALISIS TEKS";
    saveHistory('AI Detector', text.substring(0, 50));
}

// --- MUSIC PLAYER ---
let isPlaying = false;
const audio = document.getElementById('bgMusic');
const musicBtn = document.getElementById('musicBtn');

function toggleMusic() {
    if (isPlaying) {
        audio.pause();
        musicBtn.classList.remove('playing');
        musicBtn.innerHTML = '<i class="fas fa-music"></i>';
    } else {
        audio.play().catch(e => alert("Interaksi diperlukan: Klik halaman sekali lalu coba lagi."));
        musicBtn.classList.add('playing');
        musicBtn.innerHTML = '<i class="fas fa-pause"></i>';
    }
    isPlaying = !isPlaying;
}

// Start
init();