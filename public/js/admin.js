/**
 * AETHER ACADEMY - Admin Dashboard Scripts
 */

document.addEventListener('DOMContentLoaded', async () => {
    const adminNameEl = document.getElementById('student-name'); // Sidebar name label
    const adminAvatarEl = document.getElementById('user-avatar-lbl');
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
            
            sidebarLinks.forEach(l => l.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));
            
            link.classList.add('active');
            const targetPanel = document.getElementById(`tab-content-${tabId}`);
            if (targetPanel) targetPanel.classList.add('active');
            
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('active');
            }
        });
    });

    // Check Auth Status & Verify Admin Role
    let currentAdmin = null;
    try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        
        if (data.success && data.user.role === 'admin') {
            currentAdmin = data.user;
            if (adminNameEl) adminNameEl.innerText = currentAdmin.name;
            if (adminAvatarEl) adminAvatarEl.innerText = currentAdmin.name.charAt(0).toUpperCase();
            
            // Fetch Dashboard Data
            loadAdminOverviewData();
            loadAdminCourses();
            loadAdminMaterials();
            loadAdminEnrollments();
        } else {
            // Unauthorized or not admin
            window.location.href = '/login';
        }
    } catch (err) {
        console.error('Admin verification failed:', err);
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

    // Theme toggle inside Admin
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

    // ==================================================
    // 1. Overview Statistics & Recent Lists
    // ==================================================
    async function loadAdminOverviewData() {
        try {
            const response = await fetch('/api/admin/overview');
            const data = await response.json();
            
            if (data.success) {
                document.getElementById('stat-total-students').innerText = data.stats.totalStudents;
                document.getElementById('stat-total-courses').innerText = data.stats.totalCourses;
                document.getElementById('stat-total-enrollments').innerText = data.stats.totalEnrollments;
                document.getElementById('stat-total-revenue').innerText = '₹' + parseFloat(data.stats.totalRevenue).toLocaleString();
                
                // Populate overview course list
                const overviewCoursesBody = document.getElementById('overview-courses-tbody');
                overviewCoursesBody.innerHTML = '';
                data.recentCourses.slice(0, 3).forEach(c => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td><strong>${c.title}</strong></td>
                        <td>₹${parseFloat(c.price).toLocaleString()}</td>
                        <td>${c.duration}</td>
                    `;
                    overviewCoursesBody.appendChild(row);
                });

                // Populate overview enrollment list
                const overviewEnrollmentsBody = document.getElementById('overview-enrollments-tbody');
                overviewEnrollmentsBody.innerHTML = '';
                if (data.recentEnrollments.length === 0) {
                    overviewEnrollmentsBody.innerHTML = `<tr><td colspan="3" class="text-center">No recent enrollments.</td></tr>`;
                } else {
                    data.recentEnrollments.slice(0, 3).forEach(e => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${e.student_name}</td>
                            <td>${e.course_title}</td>
                            <td>₹${parseFloat(e.amount_paid).toLocaleString()}</td>
                        `;
                        overviewEnrollmentsBody.appendChild(row);
                    });
                }
            }
        } catch (error) {
            console.error('Error loading admin overview stats:', error);
        }
    }

    // ==================================================
    // 2. Manage Courses
    // ==================================================
    const courseForm = document.getElementById('course-manage-form');
    const courseEditIdEl = document.getElementById('course-edit-id');
    const courseFormTitle = document.getElementById('course-form-title');
    const btnCourseSubmit = document.getElementById('btn-course-submit');
    const btnCourseCancel = document.getElementById('btn-course-cancel');

    courseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = courseEditIdEl.value;
        const title = document.getElementById('course-title').value;
        const price = document.getElementById('course-price').value;
        const duration = document.getElementById('course-duration').value;
        const description = document.getElementById('course-description').value;
        const syllabus = document.getElementById('course-syllabus').value;
        const video = document.getElementById('course-video').value;

        // Parse syllabus arrays
        const syllabusArray = syllabus.split('\n').filter(line => line.trim() !== '');
        const videoArray = video.split('\n').filter(line => line.trim() !== '');

        const courseData = {
            title,
            price: parseFloat(price),
            duration,
            description,
            syllabus: syllabusArray.join('\n'),
            video_links: videoArray
        };

        const isEditing = id !== '';
        const url = isEditing ? `/api/admin/courses/${id}` : '/api/admin/courses';
        const method = isEditing ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(courseData)
            });

            const data = await response.json();
            if (data.success) {
                alert(isEditing ? 'Course updated successfully!' : 'Course created successfully!');
                resetCourseForm();
                loadAdminCourses();
                loadAdminOverviewData();
            } else {
                alert(data.message || 'Action failed.');
            }
        } catch (err) {
            console.error('Course save error:', err);
        }
    });

    btnCourseCancel.addEventListener('click', resetCourseForm);

    function resetCourseForm() {
        courseEditIdEl.value = '';
        courseForm.reset();
        courseFormTitle.innerText = 'Create New Batch';
        btnCourseSubmit.innerText = 'Create Course';
        btnCourseCancel.classList.add('hidden');
    }

    async function loadAdminCourses() {
        const coursesListContainer = document.getElementById('admin-courses-list');
        const courseDropdown = document.getElementById('material-course-select');
        
        try {
            const response = await fetch('/api/admin/courses');
            const data = await response.json();
            
            if (data.success) {
                coursesListContainer.innerHTML = '';
                // Populate Dropdown for uploading materials
                courseDropdown.innerHTML = '<option value="">-- Choose Course --</option>';

                data.courses.forEach(c => {
                    // Populate select dropdown
                    const option = document.createElement('option');
                    option.value = c.id;
                    option.innerText = c.title;
                    courseDropdown.appendChild(option);

                    // Populate compact list
                    const item = document.createElement('div');
                    item.className = 'compact-item';
                    item.innerHTML = `
                        <div class="compact-details">
                            <h4>${c.title}</h4>
                            <p>Price: ₹${parseFloat(c.price).toLocaleString()} • Duration: ${c.duration}</p>
                        </div>
                        <div class="compact-actions">
                            <button class="btn-icon edit" title="Edit Course"><i class="fa-solid fa-pencil"></i></button>
                            <button class="btn-icon delete" title="Delete Course"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                    `;

                    // Edit button click event
                    item.querySelector('.edit').addEventListener('click', () => {
                        courseEditIdEl.value = c.id;
                        document.getElementById('course-title').value = c.title;
                        document.getElementById('course-price').value = c.price;
                        document.getElementById('course-duration').value = c.duration;
                        document.getElementById('course-description').value = c.description;
                        document.getElementById('course-syllabus').value = c.syllabus || '';
                        document.getElementById('course-video').value = Array.isArray(c.video_links) ? c.video_links.join('\n') : '';
                        
                        courseFormTitle.innerText = 'Edit Batch Info';
                        btnCourseSubmit.innerText = 'Save Changes';
                        btnCourseCancel.classList.remove('hidden');
                    });

                    // Delete button click event
                    item.querySelector('.delete').addEventListener('click', async () => {
                        if (confirm(`Are you sure you want to delete course: ${c.title}?`)) {
                            try {
                                const delRes = await fetch(`/api/admin/courses/${c.id}`, { method: 'DELETE' });
                                const delData = await delRes.json();
                                if (delData.success) {
                                    loadAdminCourses();
                                    loadAdminOverviewData();
                                }
                            } catch (err) {
                                console.error('Delete error:', err);
                            }
                        }
                    });

                    coursesListContainer.appendChild(item);
                });
            }
        } catch (error) {
            console.error('Error loading courses:', error);
        }
    }

    // ==================================================
    // 3. Upload Study Materials
    // ==================================================
    const materialForm = document.getElementById('material-upload-form');
    
    materialForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const courseId = document.getElementById('material-course-select').value;
        const title = document.getElementById('material-title').value;
        const fileUrl = document.getElementById('material-file-url').value;

        try {
            const response = await fetch('/api/admin/materials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ course_id: parseInt(courseId), title, file_url: fileUrl })
            });

            const data = await response.json();
            if (data.success) {
                alert('Study material uploaded successfully!');
                materialForm.reset();
                loadAdminMaterials();
            } else {
                alert(data.message || 'Upload failed.');
            }
        } catch (err) {
            console.error('Material upload error:', err);
        }
    });

    async function loadAdminMaterials() {
        const materialsListContainer = document.getElementById('admin-materials-list');
        
        try {
            const response = await fetch('/api/admin/materials');
            const data = await response.json();
            
            if (data.success) {
                materialsListContainer.innerHTML = '';
                if (data.materials.length === 0) {
                    materialsListContainer.innerHTML = `<div class="text-center" style="padding: 20px; color:var(--text-muted);">No materials uploaded yet.</div>`;
                } else {
                    data.materials.forEach(m => {
                        const item = document.createElement('div');
                        item.className = 'compact-item';
                        item.innerHTML = `
                            <div class="compact-details">
                                <h4>${m.title}</h4>
                                <p>Batch ID: ${m.course_id} • Type: ${m.file_type.toUpperCase()}</p>
                            </div>
                            <div class="compact-actions">
                                <button class="btn-icon delete" title="Delete Note"><i class="fa-solid fa-trash-can"></i></button>
                            </div>
                        `;

                        item.querySelector('.delete').addEventListener('click', async () => {
                            if (confirm(`Delete note: ${m.title}?`)) {
                                try {
                                    const delRes = await fetch(`/api/admin/materials/${m.id}`, { method: 'DELETE' });
                                    const delData = await delRes.json();
                                    if (delData.success) {
                                        loadAdminMaterials();
                                    }
                                } catch (err) {
                                    console.error('Delete material error:', err);
                                }
                            }
                        });

                        materialsListContainer.appendChild(item);
                    });
                }
            }
        } catch (error) {
            console.error('Error loading materials:', error);
        }
    }

    // ==================================================
    // 4. Enrollments Tracking
    // ==================================================
    async function loadAdminEnrollments() {
        const enrollmentsTbody = document.getElementById('admin-enrollments-tbody');
        
        try {
            const response = await fetch('/api/admin/enrollments');
            const data = await response.json();
            
            if (data.success) {
                enrollmentsTbody.innerHTML = '';
                if (data.enrollments.length === 0) {
                    enrollmentsTbody.innerHTML = `<tr><td colspan="8" class="text-center">No enrollments recorded yet.</td></tr>`;
                } else {
                    data.enrollments.forEach(e => {
                        const date = new Date(e.enrolled_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        });
                        
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>#ENR-${e.id}</td>
                            <td><strong>${e.student_name}</strong></td>
                            <td>${e.student_email}</td>
                            <td>${e.course_title}</td>
                            <td><code>${e.payment_id || 'N/A'}</code></td>
                            <td>₹${parseFloat(e.amount_paid).toLocaleString()}</td>
                            <td>${date}</td>
                            <td><span class="status-badge active">${e.status}</span></td>
                        `;
                        enrollmentsTbody.appendChild(row);
                    });
                }
            }
        } catch (error) {
            console.error('Error loading enrollments:', error);
        }
    }
});
