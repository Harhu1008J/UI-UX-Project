let activeCourse = null;

async function initPlayer() {
    const urlParams = new URLSearchParams(window.location.search);
    const courseId = parseInt(urlParams.get('id'));

    if (!courseId) {
        window.location.href = '/dashboard.html';
        return;
    }

    try {
        const res = await fetch('/api/courses');
        const courses = await res.json();
        activeCourse = courses.find(c => c.id === courseId);

        if (!activeCourse) {
            window.location.href = '/dashboard.html';
            return;
        }

        renderCourse();
    } catch (err) {
        console.error('Failed to init player:', err);
    }
}

function renderCourse() {
    document.getElementById('courseTitleHeader').textContent = activeCourse.title;
    document.getElementById('playerHero').src = activeCourse.image;
    document.getElementById('playerDescription').textContent = activeCourse.description;
    updateProgress();
    renderModules();
}

function updateProgress() {
    document.getElementById('playerProgress').textContent = `${activeCourse.progress}%`;
    document.getElementById('playerProgressFill').style.width = `${activeCourse.progress}%`;
}

function renderModules() {
    const container = document.getElementById('playerModuleList');
    container.innerHTML = activeCourse.modules.map(module => `
        <div style="margin-bottom: 2rem;">
            <h4 style="color: var(--primary-light); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 1rem;">${module.title}</h4>
            ${module.tasks.map(task => `
                <div class="task-item ${task.completed ? 'completed' : ''}" onclick="toggleTask(${task.id})">
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}"></div>
                    <div class="task-text">${task.title}</div>
                </div>
            `).join('')}
        </div>
    `).join('');
}

async function toggleTask(taskId) {
    let taskToToggle = null;
    activeCourse.modules.forEach(m => {
        const found = m.tasks.find(t => t.id === taskId);
        if (found) taskToToggle = found;
    });

    if (!taskToToggle) return;

    // Handle questions
    if (taskToToggle.questions && !taskToToggle.completed) {
        startModuleQuiz(taskToToggle);
        return;
    }

    const newStatus = !taskToToggle.completed;
    
    try {
        const res = await fetch('/api/tasks/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                courseId: activeCourse.id,
                taskId: taskId,
                completed: newStatus
            })
        });

        const result = await res.json();
        if (result.success) {
            taskToToggle.completed = newStatus;
            activeCourse.progress = result.progress;
            renderModules();
            updateProgress();
        }
    } catch (err) {
        console.error('Failed to toggle task:', err);
    }
}

// Reuse quiz logic from app.js
let activeModuleTask = null;
let moduleQuizState = { current: 0, score: 0 };

function startModuleQuiz(task) {
    activeModuleTask = task;
    moduleQuizState = { current: 0, score: 0 };
    
    let modal = document.getElementById('moduleQuizModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'moduleQuizModal';
        modal.className = 'glass-card animate-up';
        modal.style = "position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2000; padding: 3rem; width: 500px; border: 1px solid var(--primary);";
        document.body.appendChild(modal);
    }
    modal.style.display = 'block';
    showModuleQuestion();
}

function showModuleQuestion() {
    const modal = document.getElementById('moduleQuizModal');
    const question = activeModuleTask.questions[moduleQuizState.current];
    modal.innerHTML = `
        <h3 style="margin-bottom: 1rem; color: var(--primary);">Knowledge Check</h3>
        <p style="margin-bottom: 2rem; font-size: 1.1rem;">${question.q}</p>
        <div id="moduleOptions">
            ${question.options.map((opt, i) => `
                <div class="quiz-option" onclick="handleModuleAnswer(${i})">${opt}</div>
            `).join('')}
        </div>
    `;
}

function handleModuleAnswer(index) {
    const question = activeModuleTask.questions[moduleQuizState.current];
    const options = document.querySelectorAll('#moduleOptions .quiz-option');
    options.forEach(opt => opt.style.pointerEvents = 'none');
    
    if (index === question.correct) {
        options[index].classList.add('correct');
        moduleQuizState.score++;
    } else {
        options[index].classList.add('wrong');
        options[question.correct].classList.add('correct');
    }

    setTimeout(() => {
        moduleQuizState.current++;
        if (moduleQuizState.current < activeModuleTask.questions.length) {
            showModuleQuestion();
        } else {
            const modal = document.getElementById('moduleQuizModal');
            const passed = moduleQuizState.score === activeModuleTask.questions.length;
            modal.innerHTML = `
                <h3>${passed ? 'Passed!' : 'Try Again'}</h3>
                <p>Score: ${moduleQuizState.score}/${activeModuleTask.questions.length}</p>
                <button onclick="finishModuleQuiz(${passed})" class="btn-primary" style="width:100%; margin-top:1rem;">${passed ? 'Continue' : 'Retry'}</button>
            `;
        }
    }, 1500);
}

function finishModuleQuiz(passed) {
    document.getElementById('moduleQuizModal').style.display = 'none';
    if (passed) {
        toggleTask(activeModuleTask.id);
    }
}

document.getElementById('playerSubmitBtn').addEventListener('click', () => {
    const input = document.getElementById('playerAssignmentInput');
    if (!input.value.trim()) return alert('Please type something!');
    
    let nextTask = null;
    activeCourse.modules.forEach(m => {
        if (!nextTask) nextTask = m.tasks.find(t => !t.completed);
    });

    if (nextTask) {
        toggleTask(nextTask.id);
        input.value = '';
        alert('Assignment submitted!');
    }
});

initPlayer();
