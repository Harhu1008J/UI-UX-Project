const express = require('express');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Database paths
const USERS_FILE = path.join(__dirname, 'users.json');
const DATA_FILE = path.join(__dirname, 'database.json');
const QUIZ_FILE = path.join(__dirname, 'quizzes.json');

// Ensure database files exist
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, JSON.stringify([]));
if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
        courses: [
            { id: 1, title: 'Introduction to Web Development', description: 'Learn the basics of HTML, CSS, and JS.', image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=400&q=80', progress: 0 },
            { id: 2, title: 'Advanced JavaScript Patterns', description: 'Master asynchronous JS and design patterns.', image: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=400&q=80', progress: 0 },
            { id: 3, title: 'UI/UX Design Essentials', description: 'Create stunning user interfaces and experiences.', image: 'https://images.unsplash.com/photo-1586717791821-3f44a563eb4c?auto=format&fit=crop&w=400&q=80', progress: 0 }
        ]
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

if (!fs.existsSync(QUIZ_FILE)) {
    const initialQuizzes = [
        {
            id: 1,
            title: 'Web Basics Assessment',
            courseId: 1,
            questions: [
                { q: 'What does HTML stand for?', options: ['Hyper Text Markup Language', 'High Tech Modern Language', 'Hyperlink Tool Markup', 'Home Tool Markup Language'], correct: 0 },
                { q: 'Which property is used to change background color?', options: ['color', 'bgcolor', 'background-color', 'fill'], correct: 2 }
            ]
        },
        {
            id: 2,
            title: 'JavaScript Logic Quiz',
            courseId: 2,
            questions: [
                { q: 'Which keyword is used to declare a constant?', options: ['var', 'let', 'const', 'fixed'], correct: 2 },
                { q: 'What is the output of typeof null?', options: ['null', 'undefined', 'object', 'string'], correct: 2 }
            ]
        }
    ];
    fs.writeFileSync(QUIZ_FILE, JSON.stringify(initialQuizzes, null, 2));
}

// Helper functions
const getUsers = () => JSON.parse(fs.readFileSync(USERS_FILE));
const saveUsers = (users) => fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

// Auth Routes
app.post('/api/signup', (req, res) => {
    const { name, email, password } = req.body;
    const users = getUsers();
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'User already exists' });
    }
    users.push({ name, email, password }); // In production, hash the password!
    saveUsers(users);
    res.json({ success: true });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.cookie('user', JSON.stringify({ name: user.name, email: user.email }), { httpOnly: false });
    res.json({ success: true, user: { name: user.name, email: user.email } });
});

// Data Routes
app.get('/api/courses', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE));
    res.json(data.courses);
});

app.get('/api/assignments', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE));
    res.json(data.assignments);
});

app.get('/api/quizzes', (req, res) => {
    const data = JSON.parse(fs.readFileSync(QUIZ_FILE));
    res.json(data);
});

app.post('/api/progress', (req, res) => {
    const { email, progress } = req.body;
    // In a real app, you'd save this to the user record
    console.log(`Progress update for ${email}:`, progress);
    res.json({ success: true });
});

app.post('/api/tasks/toggle', (req, res) => {
    const { courseId, taskId, completed } = req.body;
    const data = JSON.parse(fs.readFileSync(DATA_FILE));
    
    const course = data.courses.find(c => c.id === courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    let taskFound = false;
    course.modules.forEach(module => {
        const task = module.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = completed;
            taskFound = true;
        }
    });

    if (!taskFound) return res.status(404).json({ error: 'Task not found' });
    
    // Recalculate total progress
    const allTasks = course.modules.flatMap(m => m.tasks);
    const completedTasksCount = allTasks.filter(t => t.completed).length;
    course.progress = Math.round((completedTasksCount / allTasks.length) * 100);
    
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    res.json({ success: true, progress: course.progress });
});

app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`LMS Server running at http://localhost:${PORT}`);
});
