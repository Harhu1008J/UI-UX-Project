document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname === '/dashboard.html' || window.location.pathname === '/dashboard') {
        initDashboard();
    }
});

let currentQuizzes = [];
let activeQuiz = null;
let currentCourses = [];
let activeCourse = null;

function initDashboard() {
    loadUserData();
    loadCourses();
    loadQuizzes();
    setupNavigation();
    loadAssignments();
    setupProfile();
    updateWeeklyProgress(75);
}

function loadUserData() {
    const userCookie = document.cookie.split('; ').find(row => row.startsWith('user='));
    if (userCookie) {
        const user = JSON.parse(decodeURIComponent(userCookie.split('=')[1]));
        document.getElementById('userName').textContent = user.name;
        document.getElementById('welcomeName').textContent = user.name;
    }
}

function setupNavigation() {
    const navLinks = document.querySelectorAll('.sidebar-link');
    const sections = document.querySelectorAll('.content-section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.id.replace('nav-', 'section-');
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            sections.forEach(section => {
                section.id === targetId ? section.classList.remove('hidden') : section.classList.add('hidden');
            });
        });
    });
}

async function loadCourses() {
    const courseGrid = document.getElementById('courseGrid');
    const continueGrid = document.getElementById('continueGrid');
    if (!courseGrid) return;

    try {
        const res = await fetch('/api/courses');
        currentCourses = await res.json();

        const courseHTML = currentCourses.map(course => `
            <div class="glass-card course-card animate-up">
                <div class="course-img-wrap">
                    <img src="${course.image}" alt="${course.title}" class="course-img">
                    <div class="course-badge">${course.progress > 0 ? (course.progress === 100 ? 'Completed' : 'In Progress') : 'New'}</div>
                </div>
                <div class="course-info" style="padding: 1.5rem;">
                    <h3 style="margin-bottom: 0.5rem; font-size: 1.2rem;">${course.title}</h3>
                    <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 1.5rem;">${course.description}</p>
                    <div class="progress-bar" style="height: 6px; margin-bottom: 0.5rem;">
                        <div class="progress-fill" id="progress-fill-${course.id}" style="width: ${course.progress}%"></div>
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 600;"><span id="progress-text-${course.id}">${course.progress}</span>% Completed</span>
                        <button onclick="viewCourse(${course.id})" class="btn-primary" style="padding: 0.4rem 1rem; font-size: 0.85rem;">${course.progress > 0 ? 'Continue' : 'Start'}</button>
                    </div>
                </div>
            </div>
        `).join('');

        courseGrid.innerHTML = courseHTML;
        if (continueGrid) continueGrid.innerHTML = courseHTML;
    } catch (err) {
        console.error('Failed to load courses:', err);
    }
}

function viewCourse(courseId) {
    window.location.href = `/course-player.html?id=${courseId}`;
}

async function loadQuizzes() {
    const quizList = document.getElementById('quizList');
    if (!quizList) return;
    try {
        const res = await fetch('/api/quizzes');
        currentQuizzes = await res.json();
        quizList.innerHTML = currentQuizzes.map(quiz => `
            <div class="glass-card course-card" style="padding: 2rem; text-align: center;">
                <div style="font-size: 3rem; color: var(--primary); margin-bottom: 1.5rem;"><i class="fas fa-file-alt"></i></div>
                <h3 style="margin-bottom: 0.5rem;">${quiz.title}</h3>
                <button onclick="startQuiz(${quiz.id})" class="btn-primary" style="width: 100%;">Start Quiz</button>
            </div>
        `).join('');
    } catch (e) {}
}

let currentAssignments = [];
async function loadAssignments() {
    const assignmentsGrid = document.getElementById('assignmentsGrid');
    if (!assignmentsGrid) return;
    try {
        const res = await fetch('/api/assignments');
        currentAssignments = await res.json();
        assignmentsGrid.innerHTML = currentAssignments.map(a => `
            <div class="glass-card assignment-card" style="margin-bottom: 1rem; padding: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
                <div><h4>${a.title}</h4><p style="font-size: 0.8rem; color: var(--text-muted);">Due: ${a.dueDate}</p></div>
                <div style="display: flex; align-items: center; gap: 2rem;">
                    <span style="background: rgba(139, 92, 246, 0.1); color: var(--primary); padding: 0.4rem 1rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600;">${a.status}</span>
                    <button class="btn-primary" style="padding: 0.5rem 1rem; font-size: 0.8rem;" onclick="solveAssignment(${a.id})">Solve</button>
                </div>
            </div>
        `).join('');
    } catch (e) {}
}

let activeAssignment = null;
let assignmentState = { current: 0, score: 0 };
function solveAssignment(id) {
    activeAssignment = currentAssignments.find(a => a.id === id);
    if (!activeAssignment) return;
    assignmentState = { current: 0, score: 0 };
    let modal = document.getElementById('assignmentModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'assignmentModal';
        modal.className = 'glass-card animate-up';
        modal.style = "position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2000; padding: 3rem; width: 550px; border: 1px solid var(--accent);";
        document.body.appendChild(modal);
    }
    modal.style.display = 'block';
    showAssignmentQuestion();
}

function showAssignmentQuestion() {
    const modal = document.getElementById('assignmentModal');
    const question = activeAssignment.questions[assignmentState.current];
    modal.innerHTML = `
        <h3 style="margin-bottom: 1.5rem;">${activeAssignment.title}</h3>
        <p style="margin-bottom: 2rem; font-size: 1.2rem;">${question.q}</p>
        <div id="assignmentOptions">
            ${question.options.map((opt, i) => `<div class="quiz-option" onclick="handleAssignmentAnswer(${i})">${opt}</div>`).join('')}
        </div>
    `;
}

function handleAssignmentAnswer(index) {
    const question = activeAssignment.questions[assignmentState.current];
    if (index === question.correct) assignmentState.score++;
    assignmentState.current++;
    if (assignmentState.current < activeAssignment.questions.length) {
        showAssignmentQuestion();
    } else {
        const modal = document.getElementById('assignmentModal');
        modal.innerHTML = `<h3>Submitted!</h3><p style="margin:1.5rem 0;">Score: ${assignmentState.score}/${activeAssignment.questions.length}</p><button onclick="closeAssignment()" class="btn-primary" style="width:100%;">Close</button>`;
        activeAssignment.status = 'Submitted';
        loadAssignments();
    }
}
function closeAssignment() { document.getElementById('assignmentModal').style.display = 'none'; }

function updateWeeklyProgress(percent) {
    const circle = document.getElementById('weeklyProgress');
    const text = document.getElementById('progressPercent');
    if (!circle) return;
    const radius = circle.r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    circle.style.strokeDashoffset = circumference - (percent / 100) * circumference;
    text.textContent = `${percent}%`;
}

function setupProfile() {
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', (e) => { e.preventDefault(); alert('Profile updated!'); });
    }
}
