/**
 * AETHER ACADEMY - Courses Catalog scripts
 */

document.addEventListener('DOMContentLoaded', async () => {
    let currentUser = null;
    let allCourses = [];
    
    // UI elements
    const loginNavBtn = document.getElementById('btn-login-nav');
    const userProfileNav = document.getElementById('user-profile-nav');
    const avatarNavLbl = document.getElementById('avatar-nav-lbl');
    const nameNavLbl = document.getElementById('name-nav-lbl');
    
    const dashboardNav = document.getElementById('nav-item-dashboard');
    const adminNav = document.getElementById('nav-item-admin');
    
    const searchInput = document.getElementById('course-search-input');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const coursesContainer = document.getElementById('courses-catalog-container');

    // Syllabus Modal elements
    const syllabusModal = document.getElementById('syllabus-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const modalBadge = document.getElementById('modal-course-badge');
    const modalTitle = document.getElementById('modal-course-title');
    const modalDuration = document.getElementById('modal-course-duration');
    const modalSyllabusList = document.getElementById('modal-syllabus-list');
    const modalOriginalPrice = document.getElementById('modal-original-price');
    const modalPrice = document.getElementById('modal-price');
    const modalEnrollBtn = document.getElementById('modal-enroll-btn');

    let activeSelectedCourse = null;

    // 1. Verify Authentication State
    try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            
            // Show Profile in navbar
            if (loginNavBtn) loginNavBtn.classList.add('hidden');
            if (userProfileNav) {
                userProfileNav.classList.remove('hidden');
                avatarNavLbl.innerText = currentUser.name.charAt(0).toUpperCase();
                nameNavLbl.innerText = currentUser.name.split(' ')[0];
            }
            
            // Enable Dashboard links
            if (currentUser.role === 'admin') {
                if (adminNav) adminNav.classList.remove('hidden');
            } else {
                if (dashboardNav) dashboardNav.classList.remove('hidden');
            }
        }
    } catch (err) {
        console.log('User not logged in or session expired.');
    }

    // 2. Fetch all courses from server
    await fetchCourses();

    async function fetchCourses() {
        try {
            // Using public courses endpoint
            const response = await fetch('/api/courses');
            const data = await response.json();
            
            if (data.success) {
                allCourses = data.courses;
                renderCoursesList(allCourses);
            } else {
                coursesContainer.innerHTML = `<div class="error-state">Unable to load courses.</div>`;
            }
        } catch (error) {
            console.error('Error fetching courses catalog:', error);
            coursesContainer.innerHTML = `<div class="error-state">Error loading courses. Please refresh.</div>`;
        }
    }

    function renderCoursesList(courses) {
        if (!courses || courses.length === 0) {
            coursesContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-graduation-cap"></i>
                    <p>No matching courses found.</p>
                </div>`;
            return;
        }

        coursesContainer.innerHTML = '';
        courses.forEach(course => {
            const card = document.createElement('div');
            card.className = 'course-card';
            
            // Map categories for badges
            let badgeType = 'popular';
            let badgeText = 'Popular';
            const titleLower = course.title.toLowerCase();
            
            if (titleLower.includes('jee') || titleLower.includes('engineering')) {
                badgeType = 'popular';
                badgeText = 'IIT-JEE';
            } else if (titleLower.includes('neet') || titleLower.includes('medical')) {
                badgeType = 'premium';
                badgeText = 'NEET';
            } else if (titleLower.includes('dev') || titleLower.includes('bootcamp')) {
                badgeType = 'trending';
                badgeText = 'Development';
            }

            card.innerHTML = `
                <div class="course-badge ${badgeType}">${badgeText}</div>
                <div class="course-thumb">
                    <img src="${course.thumbnail_url || 'assets/course_webdev.png'}" alt="${course.title}">
                </div>
                <div class="course-body">
                    <div class="course-meta">
                        <span><i class="fa-regular fa-clock"></i> ${course.duration}</span>
                        <span><i class="fa-regular fa-user"></i> Batch Program</span>
                    </div>
                    <h3 class="course-title">${course.title}</h3>
                    <p class="course-summary">${course.description}</p>
                    <div class="course-features">
                        <span><i class="fa-solid fa-circle-check"></i> Study Materials Included</span>
                        <span><i class="fa-solid fa-circle-check"></i> Video Lectures Library</span>
                    </div>
                    <div class="course-footer">
                        <div class="course-price">
                            <span class="original">₹${parseFloat(course.price * 2).toLocaleString()}</span>
                            <span class="sale">₹${parseFloat(course.price).toLocaleString()}</span>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <button class="btn btn-secondary btn-sm btn-syllabus">Syllabus</button>
                            <button class="btn btn-primary btn-sm btn-enroll">Enroll</button>
                        </div>
                    </div>
                </div>
            `;

            // Syllabus modal hook
            card.querySelector('.btn-syllabus').addEventListener('click', () => {
                openSyllabusModal(course, badgeText, badgeType);
            });

            // Direct enrollment hook
            card.querySelector('.btn-enroll').addEventListener('click', () => {
                initiateCheckout(course);
            });

            coursesContainer.appendChild(card);
        });
    }

    // 3. Search and Category Filter handlers
    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
    }

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            applyFilters();
        });
    });

    function applyFilters() {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const activeTab = document.querySelector('.filter-tab.active');
        const category = activeTab ? activeTab.getAttribute('data-category') : 'all';

        let filtered = allCourses;

        // Apply Category filter
        if (category !== 'all') {
            filtered = filtered.filter(course => {
                const titleLower = course.title.toLowerCase();
                if (category === 'engineering') {
                    return titleLower.includes('jee') || titleLower.includes('engineering');
                } else if (category === 'medical') {
                    return titleLower.includes('neet') || titleLower.includes('medical');
                } else if (category === 'webdev') {
                    return titleLower.includes('dev') || titleLower.includes('bootcamp');
                }
                return true;
            });
        }

        // Apply Search query
        if (query) {
            filtered = filtered.filter(course => {
                return course.title.toLowerCase().includes(query) || 
                       course.description.toLowerCase().includes(query);
            });
        }

        renderCoursesList(filtered);
    }

    // 4. Syllabus Modal management
    function openSyllabusModal(course, badgeText, badgeType) {
        activeSelectedCourse = course;
        
        modalBadge.className = `course-badge ${badgeType}`;
        modalBadge.innerText = badgeText;
        modalTitle.innerText = course.title;
        modalDuration.innerHTML = `<i class="fa-regular fa-clock"></i> ${course.duration} duration`;
        
        // Parse syllabus lines
        modalSyllabusList.innerHTML = '';
        const syllabusLines = course.syllabus ? course.syllabus.split('\n') : ['Core Syllabus Materials', 'Daily Mock Tests', 'Interactive Doubt Panels'];
        syllabusLines.forEach(line => {
            if (line.trim() !== '') {
                const li = document.createElement('li');
                li.innerText = line.trim();
                modalSyllabusList.appendChild(li);
            }
        });

        modalOriginalPrice.innerText = `₹${parseFloat(course.price * 2).toLocaleString()}`;
        modalPrice.innerText = `₹${parseFloat(course.price).toLocaleString()}`;

        syllabusModal.classList.add('active');
    }

    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', closeSyllabusModal);
    }
    
    // Close modal by clicking backdrop
    syllabusModal.addEventListener('click', (e) => {
        if (e.target === syllabusModal) {
            closeSyllabusModal();
        }
    });

    function closeSyllabusModal() {
        syllabusModal.classList.remove('active');
        activeSelectedCourse = null;
    }

    // Modal Enroll button
    modalEnrollBtn.addEventListener('click', () => {
        if (activeSelectedCourse) {
            const courseToEnroll = activeSelectedCourse;
            closeSyllabusModal();
            initiateCheckout(courseToEnroll);
        }
    });

    // ==================================================
    // 5. Checkout & Payment Integrations
    // ==================================================
    async function initiateCheckout(course) {
        if (!currentUser) {
            alert('Please sign in to your student account to enroll in courses.');
            window.location.href = '/login';
            return;
        }

        if (currentUser.role === 'admin') {
            alert('You are logged in as an Administrator. Please log in as a student to buy courses.');
            return;
        }

        try {
            // Request backend order creation
            const response = await fetch('/api/payment/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ course_id: course.id })
            });

            const data = await response.json();
            
            if (!data.success) {
                alert(data.message || 'Error creating checkout session.');
                return;
            }

            // A. If Server detects no Razorpay key / fallback simulation is active:
            if (data.testMode) {
                const proceed = confirm(`[DEMO CHECKOUT MODE]\n\nDo you want to simulate a payment checkout for:\nBatch: ${course.title}\nAmount: ₹${parseFloat(course.price).toLocaleString()}?`);
                if (proceed) {
                    // Send mock verification
                    const verifyResponse = await fetch('/api/payment/verify-signature', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            course_id: course.id,
                            payment_id: 'pay_demo_' + Math.floor(Math.random() * 1000000000),
                            isDemo: true
                        })
                    });
                    
                    const verifyData = await verifyResponse.json();
                    if (verifyData.success) {
                        alert('Payment simulated successfully! Welcome to the course.');
                        window.location.href = '/dashboard';
                    } else {
                        alert(verifyData.message || 'Verification failed.');
                    }
                }
            } else {
                // B. Real Razorpay checkout flow
                const options = {
                    key: data.key,
                    amount: data.amount,
                    currency: "INR",
                    name: "Aether Academy",
                    description: "Enrollment fee for " + course.title,
                    order_id: data.orderId,
                    handler: async function (paymentRes) {
                        try {
                            const verifyRes = await fetch('/api/payment/verify-signature', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    razorpay_order_id: paymentRes.razorpay_order_id,
                                    razorpay_payment_id: paymentRes.razorpay_payment_id,
                                    razorpay_signature: paymentRes.razorpay_signature,
                                    course_id: course.id
                                })
                            });
                            
                            const verifyData = await verifyRes.json();
                            if (verifyData.success) {
                                alert('Enrollment successful! Redirecting to your dashboard.');
                                window.location.href = '/dashboard';
                            } else {
                                alert(verifyData.message || 'Payment signature mismatch.');
                            }
                        } catch (err) {
                            console.error('Razorpay handler verification error:', err);
                        }
                    },
                    prefill: {
                        name: currentUser.name,
                        email: currentUser.email
                    },
                    theme: {
                        color: "#8b5cf6"
                    }
                };
                
                const rzp = new Razorpay(options);
                rzp.open();
            }
        } catch (error) {
            console.error('Checkout error:', error);
            alert('Server error starting checkout. Please try again.');
        }
    }

    // Theme toggler in Catalog Navbar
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
