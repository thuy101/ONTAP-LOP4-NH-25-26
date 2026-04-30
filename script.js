let currentSubject = "", examQuestions = [], currentIndex = 0;
let timerInterval, studentName = "", studentClass = "", seconds = 0;
let userAnswers = {}, isSubmitted = false;

function startApp() {
    studentName = document.getElementById('student-name').value.trim();
    studentClass = document.getElementById('student-class').value.trim();
    if (!studentName || !studentClass) return alert("Em nhập đầy đủ Tên và Lớp nhé!");
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('home-screen').classList.remove('hidden');
}

function showHomeScreen() {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    document.getElementById('home-screen').classList.remove('hidden');
}

function logout() { location.reload(); }

function showExamList(subject) {
    currentSubject = subject;
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    document.getElementById('exam-list-screen').classList.remove('hidden');
    document.getElementById('selected-subject-display').innerText = "MÔN: " + subject.toUpperCase();
    const container = document.getElementById('exam-buttons');
    container.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
        const btn = document.createElement('button');
        btn.innerText = "ĐỀ SỐ " + i;
        btn.className = "btn-sub-item btn-exam-item " + (i % 2 === 0 ? "green" : "orange");
        btn.onclick = () => startQuiz(i);
        container.appendChild(btn);
    }
}

function startQuiz(examNum) {
    let pool = window.questions[currentSubject];
    if(!pool || pool.length === 0) return alert("Chưa có dữ liệu!");
    
    let step = Math.floor(pool.length / 5);
    let startIdx = (examNum - 1) * step;
    examQuestions = [];
    for(let i=0; i<10; i++) {
        examQuestions.push(pool[(startIdx + i) % pool.length]);
    }

    currentIndex = 0; userAnswers = {}; isSubmitted = false; seconds = 0;
    document.getElementById('exam-list-screen').classList.add('hidden');
    document.getElementById('quiz-screen').classList.remove('hidden');
    
    // Đổ thông tin học sinh vào cột bên trái[cite: 8]
    document.getElementById('info-name').innerText = studentName;
    document.getElementById('info-class').innerText = studentClass;

    document.getElementById('header-subject-name').innerText = `${currentSubject} - Đề ${examNum}`;
    document.getElementById('result-box').classList.add('hidden');
    document.getElementById('submit-btn').classList.remove('hidden');
    renderNav();
    showQuestion(0);
    startTimer();
}

function showQuestion(idx) {
    currentIndex = idx;
    const qArea = document.getElementById('question-area');
    const q = examQuestions[idx];
    document.querySelectorAll('.nav-q-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`nav-q-${idx}`).classList.add('active');

    let html = `<div style="font-size:20px; font-weight:bold; color:var(--red); margin-bottom:15px;">Câu ${idx + 1}: ${q.q}</div>`;
    
    if (q.type && q.type.startsWith("group")) {
        q.subQuestions.forEach((sub, sIdx) => {
            const saved = userAnswers[`q${idx}_s${sIdx}`];
            const correctVal = q.type === "group-fill" ? q.corrects[sIdx] : q.subQuestions[sIdx].correct;
            let style = isSubmitted ? (saved == correctVal ? "background:#C8E6C9" : "background:#FFCDD2") : "";

            html += `<div style="padding:10px; border:1px solid #eee; border-radius:10px; margin-bottom:10px; ${style}">
                <p>${sub.text.replace('(....)', '______')}</p>
                <select onchange="saveAns(${idx}, ${sIdx}, this.value)" ${isSubmitted?'disabled':''} style="width:100%; padding:8px; border-radius:5px;">
                    <option value="">-- Chọn đáp án --</option>
                    ${q.type === 'group-ds' ? 
                        `<option value="0" ${saved=='0'?'selected':''}>Đúng</option><option value="1" ${saved=='1'?'selected':''}>Sai</option>` : 
                        q.options.map((o, oi) => `<option value="${oi}" ${saved==oi?'selected':''}>${o}</option>`).join('')}
                </select>
                ${isSubmitted ? `<div style="color:green; font-weight:bold; font-size:13px; margin-top:5px;">Đáp án đúng: ${q.type==='group-ds'?(correctVal==0?'Đúng':'Sai'):q.options[correctVal]}</div>` : ''}
            </div>`;
        });
    } else {
        q.a.forEach((opt, i) => {
            let cls = "";
            if(isSubmitted) {
                if(i == q.correct) cls = "background:#C8E6C9; border-color:green;";
                else if(userAnswers[`q${idx}`] == i) cls = "background:#FFCDD2; border-color:red;";
            } else if(userAnswers[`q${idx}`] == i) {
                cls = "background:#FFF9C4; border-color:#FBC02D;";
            }
            html += `<label class="ans-opt" style="display:block; padding:12px; border:2px solid #eee; border-radius:15px; margin-bottom:8px; cursor:pointer; ${cls}">
                <input type="radio" name="q${idx}" value="${i}" ${userAnswers[`q${idx}`]==i?'checked':''} ${isSubmitted?'disabled':''} onchange="saveAns(${idx}, -1, this.value)"> ${opt}
            </label>`;
        });
    }
    qArea.innerHTML = html;
}

function saveAns(qIdx, sIdx, val) {
    if (isSubmitted) return;
    if (sIdx === -1) userAnswers[`q${qIdx}`] = val;
    else userAnswers[`q${qIdx}_s${sIdx}`] = val;
    document.getElementById(`nav-q-${qIdx}`).classList.add('done');
}

function renderNav() {
    const nav = document.getElementById('question-nav');
    nav.innerHTML = "";
    examQuestions.forEach((_, i) => {
        const btn = document.createElement('button');
        btn.className = "nav-q-btn"; btn.id = "nav-q-" + i;
        btn.innerText = i + 1; btn.onclick = () => showQuestion(i);
        nav.appendChild(btn);
    });
}

function submitQuiz() {
    if(!confirm("Em muốn nộp bài?")) return;
    isSubmitted = true; clearInterval(timerInterval);
    let score = 0;
    examQuestions.forEach((q, idx) => {
        let isRight = false;
        if (q.type && q.type.startsWith("group")) {
            let allCorrect = true;
            let total = q.type === "group-fill" ? q.corrects.length : q.subQuestions.length;
            for(let s=0; s<total; s++) { if (userAnswers[`q${idx}_s${s}`] != (q.type === "group-fill" ? q.corrects[s] : q.subQuestions[s].correct)) allCorrect = false; }
            if (allCorrect) isRight = true;
        } else { if (userAnswers[`q${idx}`] == q.correct) isRight = true; }
        if (isRight) score++;
        document.getElementById(`nav-q-${idx}`).style.background = isRight ? "#4CAF50" : "#F44336";
        document.getElementById(`nav-q-${idx}`).style.color = "white";
    });

    // Cập nhật thông báo Đạt/Chưa đạt[cite: 8]
    let resultStatus = score >= 8 ? "<span style='color:green; font-weight:bold;'>ĐẠT</span>" : "<span style='color:red; font-weight:bold;'>CHƯA ĐẠT</span>";
    document.getElementById('result-box').classList.remove('hidden');
    document.getElementById('final-score').innerHTML = `
        <div style="font-size:24px; margin-bottom:10px;">${score}/10 ĐIỂM</div>
        <div style="font-size:18px;">Kết quả: ${resultStatus}</div>
    `;

    saveGoldBoard(score);
    showQuestion(0);
}

function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        seconds++;
        let m = Math.floor(seconds / 60).toString().padStart(2, '0');
        let s = (seconds % 60).toString().padStart(2, '0');
        document.getElementById('timer').innerText = `⏱ ${m}:${s}`;
    }, 1000);
}

function saveGoldBoard(score) {
    let boards = JSON.parse(localStorage.getItem('goldBoard') || "[]");
    boards.push({ name: studentName, class: studentClass, subject: currentSubject, score: score + "/10", time: document.getElementById('timer').innerText, date: new Date().toLocaleString('vi-VN') });
    localStorage.setItem('goldBoard', JSON.stringify(boards));
}

function showGoldBoard() {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    document.getElementById('gold-board-screen').classList.remove('hidden');
    const body = document.getElementById('gold-board-body');
    body.innerHTML = "";
    let boards = JSON.parse(localStorage.getItem('goldBoard') || "[]");
    boards.reverse().slice(0, 50).forEach(b => {
        body.innerHTML += `<tr><td>${b.date}</td><td>${b.name}</td><td>${b.class}</td><td>${b.subject}</td><td>${b.score}</td><td>${b.time}</td></tr>`;
    });
}
function nextQuestion() { if (currentIndex < 9) showQuestion(currentIndex + 1); }
function prevQuestion() { if (currentIndex > 0) showQuestion(currentIndex - 1); }
function backToMenu() { if(confirm("Quay về màn hình chính?")) showHomeScreen(); }