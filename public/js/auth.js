let isLogin = true;

const authForm = document.getElementById('authForm');
const toggleAuth = document.getElementById('toggleAuth');

if (toggleAuth) {
    toggleAuth.addEventListener('click', (e) => {
        e.preventDefault();
        isLogin = !isLogin;
        
        document.getElementById('authTitle').innerText = isLogin ? 'Welcome Back' : 'Create Account';
        document.getElementById('authSubtitle').innerText = isLogin ? 'Please enter your details to login' : 'Join our learning community today';
        document.getElementById('nameGroup').style.display = isLogin ? 'none' : 'block';
        document.getElementById('authBtn').innerText = isLogin ? 'Sign In' : 'Sign Up';
        document.getElementById('toggleText').innerText = isLogin ? "Don't have an account?" : "Already have an account?";
        toggleAuth.innerText = isLogin ? 'Sign Up' : 'Sign In';
    });
}

if (authForm) {
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const name = !isLogin ? document.getElementById('name').value : '';

        const endpoint = isLogin ? '/api/login' : '/api/signup';
        const payload = isLogin ? { email, password } : { name, email, password };

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (res.ok) {
                if (isLogin) {
                    window.location.href = '/dashboard.html';
                } else {
                    alert('Account created! Please log in.');
                    isLogin = true;
                    toggleAuth.click();
                }
            } else {
                alert(data.error || 'An error occurred');
            }
        } catch (err) {
            console.error('Auth error:', err);
            alert('Server connection failed');
        }
    });
}

function logout() {
    document.cookie = "user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    window.location.href = '/';
}

function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
        try {
            return JSON.parse(decodeURIComponent(parts.pop().split(';').shift()));
        } catch (e) {
            return null;
        }
    }
    return null;
}

// Global session check for protected pages
if (window.location.pathname === '/dashboard.html') {
    const user = getCookie('user');
    if (!user) {
        window.location.href = '/login.html';
    } else {
        const nameElements = ['userName', 'welcomeName'];
        nameElements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerText = user.name;
        });
    }
}
