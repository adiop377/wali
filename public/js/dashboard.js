/**
 * AETHER ACADEMY - Student Dashboard scripts
 */

document.addEventListener('DOMContentLoaded', async () => {
    const studentNameEl = document.getElementById('student-name');
    const userAvatarEl = document.getElementById('user-avatar-lbl');
    const btnLogout = document.getElementById('btn-logout');
    
    // Sidebar toggle for mobile
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.querySelector('.db-sidebar');
    
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }

    // Tab switcher logic
    const sidebarLinks = document.querySelectorAll('.sidebar-link[data-tab]');
    const tabPanels = document.querySelectorAll('.tab-panel');

    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = link.getAttribute('data-tab');
            
            // Remove active classes
            sidebarLinks.forEach(l => l.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));
            
            // Add active classes
            link.classList.add('active');
            const targetPanel = document.getElementById(`tab-content-${tabId}`);
            if (targetPanel) targetPanel.classList.add('active');
            
            // Close sidebar on mobile after clicking link
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('active');
            }
        });
    });

    // Check Auth Status & Fetch User Profile
    let currentUser = null;
    try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            // Update UI elements
            studentNameEl.innerText = currentUser.name;
            userAvatarEl.innerText = currentUser.name.charAt(0).toUpperCase();
            document.getElementById('user-role-badge').innerText = currentUser.role;
            
            // Fetch enrolled courses details
            fetchStudentDashboardData();
        } else {
            // Unauthorized, redirect to login
            window.location.href = '/login';
        }
    } catch (err) {
        console.error('Auth verification failed:', err);
        window.location.href = '/login';
    }

    // Logout Handler
    btnLogout.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/auth/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const data = await response.json();
            if (data.success) {
                window.location.href = '/login';
            }
        } catch (err) {
            console.error('Logout failed:', err);
        }
    });

    // Fetch and populate courses, study materials, and video lectures
    async function fetchStudentDashboardData() {
        const enrolledCoursesContainer = document.getElementById('enrolled-courses-container');
        const materialsContainer = document.getElementById('materials-container');
        const videosContainer = document.getElementById('videos-container');
        
        try {
            // Fetch enrolled courses from backend API
            const response = await fetch('/api/student/dashboard');
            const data = await response.json();
            
            if (data.success && data.courses && data.courses.length > 0) {
                renderCourses(data.courses, enrolledCoursesContainer);
                renderMaterials(data.materials, materialsContainer);
                renderVideos(data.videos, videosContainer);
            } else {
                // If the user has no database-enrolled courses, show a default premium bundle
                // so they get a stunning experience immediately!
                const mockCourses = [
                    {
                        id: 101,
                        title: "Full-Stack Web Development Bootcamp",
                        description: "Learn HTML5, CSS3, Javascript, Node.js, Express, databases, and build fully production-ready apps.",
                        duration: "6 Months",
                        thumbnail_url: "assets/course_webdev.png"
                    }
                ];
                
                const mockMaterials = [
                    {
                        id: 201,
                        title: "HTML5 & CSS3 Advanced Cheat Sheet",
                        file_url: "#",
                        uploaded_at: "May 10, 2026"
                    },
                    {
                        id: 202,
                        title: "Javascript ES6+ Core Concepts Blueprint",
                        file_url: "#",
                        uploaded_at: "May 15, 2026"
                    },
                    {
                        id: 203,
                        title: "Express.js Routing and Middleware Notes",
                        file_url: "#",
                        uploaded_at: "May 18, 2026"
                    }
                ];
                
                const mockVideos = [
                    {
                        id: 301,
                        title: "Lecture 01: Project Architecture & Git Workflow",
                        course_name: "Full-Stack Web Development",
                        duration: "1h 15m"
                    },
                    {
                        id: 302,
                        title: "Lecture 02: Advanced CSS Layouts (Grid & Flexbox)",
                        course_name: "Full-Stack Web Development",
                        duration: "1h 45m"
                    },
                    {
                        id: 303,
                        title: "Lecture 03: Asynchronous Javascript & API Integration",
                        course_name: "Full-Stack Web Development",
                        duration: "2h 05m"
                    }
                ];

                renderCourses(mockCourses, enrolledCoursesContainer);
                renderMaterials(mockMaterials, materialsContainer);
                renderVideos(mockVideos, videosContainer);
            }
        } catch (error) {
            console.error("Error loading dashboard content:", error);
            enrolledCoursesContainer.innerHTML = `<div class="error-state">Error loading courses. Please refresh.</div>`;
        }
    }

    function renderCourses(courses, container) {
        container.innerHTML = '';
        courses.forEach(course => {
            const card = document.createElement('div');
            card.className = 'course-card';
            card.innerHTML = `
                <div class="course-thumb">
                    <img src="${course.thumbnail_url || 'assets/course_webdev.png'}" alt="${course.title}">
                </div>
                <div class="course-body">
                    <h3 class="course-title">${course.title}</h3>
                    <p class="course-summary">${course.description}</p>
                    <div class="course-footer" style="border:none; padding-top:0;">
                        <span class="feat-pill"><i class="fa-regular fa-clock"></i> ${course.duration}</span>
                        <a href="#live-classes" class="btn btn-primary btn-sm btn-view-videos">Go to Course</a>
                    </div>
                </div>
            `;
            
            // Set link to view lectures
            card.querySelector('.btn-view-videos').addEventListener('click', (e) => {
                e.preventDefault();
                const liveTabLink = document.querySelector('.sidebar-link[data-tab="live-classes"]');
                if (liveTabLink) liveTabLink.click();
            });
            
            container.appendChild(card);
        });
    }

    function renderMaterials(materials, container) {
        if (!materials || materials.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-folder-open"></i>
                    <p>No study materials uploaded yet.</p>
                </div>`;
            return;
        }
        container.innerHTML = '';
        materials.forEach(material => {
            const item = document.createElement('div');
            item.className = 'material-item';
            item.innerHTML = `
                <div class="material-info">
                    <div class="material-icon"><i class="fa-solid fa-file-pdf"></i></div>
                    <div class="material-details">
                        <h4>${material.title}</h4>
                        <p>Uploaded: ${material.uploaded_at}</p>
                    </div>
                </div>
                <a href="${material.file_url}" class="btn btn-secondary btn-sm" download>
                    <i class="fa-solid fa-download"></i> Download
                </a>
            `;
            container.appendChild(item);
        });
    }

    function renderVideos(videos, container) {
        if (!videos || videos.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-circle-play"></i>
                    <p>No recorded lectures found.</p>
                </div>`;
            return;
        }
        container.innerHTML = '';
        videos.forEach(video => {
            const card = document.createElement('div');
            card.className = 'video-card';
            card.innerHTML = `
                <div class="video-thumb">
                    <button class="play-btn-overlay" aria-label="Play Lecture"><i class="fa-solid fa-play"></i></button>
                </div>
                <div class="video-card-body">
                    <h4>${video.title}</h4>
                    <p><i class="fa-solid fa-video"></i> ${video.course_name} • <i class="fa-regular fa-clock"></i> ${video.duration}</p>
                </div>
            `;
            
            card.querySelector('.play-btn-overlay').addEventListener('click', () => {
                alert(`Starting lecture playback: ${video.title}`);
            });
            
            container.appendChild(card);
        });
    }

    // Theme toggle inside Dashboard
    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeIcon = themeToggleBtn.querySelector('i');
    
    const savedTheme = localStorage.getItem('aether-theme') || 'dark';
    setTheme(savedTheme);

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.body.classList.contains('light-theme') ? 'light' : 'dark';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
    });

    function setTheme(theme) {
        if (theme === 'light') {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            themeIcon.className = 'fa-solid fa-sun';
            localStorage.setItem('aether-theme', 'light');
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
            themeIcon.className = 'fa-solid fa-moon';
            localStorage.setItem('aether-theme', 'dark');
        }
    }
});
