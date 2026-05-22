/**
 * AETHER ACADEMY - Main Client Script
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Theme Toggle Logic
    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeIcon = themeToggleBtn.querySelector('i');
    
    // Check saved theme or default to dark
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

    // 2. Mobile Responsive Menu
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    mobileMenuToggle.addEventListener('click', () => {
        mobileMenuToggle.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // Close menu when a link is clicked
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileMenuToggle.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });

    // 3. Smooth Header Shrink on Scroll
    const header = document.getElementById('main-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // 4. Scroll Spy - Highlight Active Navigation Links
    const sections = document.querySelectorAll('section[id]');
    
    function scrollSpy() {
        const scrollY = window.pageYOffset;
        
        sections.forEach(current => {
            const sectionHeight = current.offsetHeight;
            const sectionTop = current.offsetTop - 100;
            const sectionId = current.getAttribute('id');
            const correspondingLink = document.querySelector(`.nav-link[href*=${sectionId}]`);
            
            if (correspondingLink) {
                if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                    navLinks.forEach(link => link.classList.remove('active'));
                    correspondingLink.classList.add('active');
                }
            }
        });
    }
    window.addEventListener('scroll', scrollSpy);

    // 5. Stat Counter Animation
    const statsSection = document.getElementById('stats');
    const statValues = document.querySelectorAll('.stat-value');
    let animated = false;

    const countUp = (element) => {
        const target = parseFloat(element.getAttribute('data-target'));
        const isDecimal = target % 1 !== 0;
        let count = 0;
        const duration = 2000; // 2 seconds
        const speed = duration / (isDecimal ? target * 10 : target);
        
        const updateCount = () => {
            if (isDecimal) {
                count += 0.1;
                if (count >= target) {
                    element.innerText = target.toFixed(1) + '/5';
                } else {
                    element.innerText = count.toFixed(1);
                    setTimeout(updateCount, speed);
                }
            } else {
                const increment = Math.ceil(target / 100);
                count += increment;
                if (count >= target) {
                    element.innerText = target.toLocaleString() + (target === 24 ? '+' : '+');
                } else {
                    element.innerText = count.toLocaleString() + '+';
                    setTimeout(updateCount, 20);
                }
            }
        };
        updateCount();
    };

    const statsObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !animated) {
                statValues.forEach(val => countUp(val));
                animated = true;
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    if (statsSection) {
        statsObserver.observe(statsSection);
    }

    // 6. Newsletter Subscription Form Handler
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = newsletterForm.querySelector('input[type="email"]');
            const userEmail = emailInput.value;
            
            // Premium custom toast/alert simulation
            showToast(`Thank you! Subscription successful for: ${userEmail}`, 'success');
            emailInput.value = '';
        });
    }

    // Custom Toast Helper
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `custom-toast ${type}`;
        
        let icon = '<i class="fa-solid fa-circle-info"></i>';
        if (type === 'success') icon = '<i class="fa-solid fa-circle-check"></i>';
        if (type === 'error') icon = '<i class="fa-solid fa-triangle-exclamation"></i>';

        toast.innerHTML = `
            ${icon}
            <span>${message}</span>
        `;

        document.body.appendChild(toast);

        // Toast styling injection dynamically if not present
        if (!document.getElementById('toast-styles')) {
            const styles = document.createElement('style');
            styles.id = 'toast-styles';
            styles.textContent = `
                .custom-toast {
                    position: fixed;
                    bottom: 30px;
                    right: 30px;
                    background: rgba(17, 24, 39, 0.85);
                    border: 1px solid var(--border-color);
                    backdrop-filter: blur(12px);
                    color: var(--text-primary);
                    padding: 16px 24px;
                    border-radius: 12px;
                    box-shadow: var(--shadow-main);
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    z-index: 9999;
                    animation: slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards;
                    font-family: var(--font-heading);
                    font-weight: 600;
                    font-size: 0.9rem;
                }
                .light-theme .custom-toast {
                    background: rgba(255, 255, 255, 0.9);
                }
                .custom-toast.success i { color: var(--accent-cyan); }
                .custom-toast.error i { color: var(--accent-pink); }
                .custom-toast.info i { color: var(--accent-purple); }
                
                @keyframes slideIn {
                    from { transform: translateY(50px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                @keyframes slideOut {
                    from { transform: translateY(0); opacity: 1; }
                    to { transform: translateY(50px); opacity: 0; }
                }
            `;
            document.head.appendChild(styles);
        }

        // Auto remove toast
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 4000);
    }
});
