document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.getElementById('navbar');
    const contactForm = document.getElementById('contactForm');
    const statusMessage = document.getElementById('statusMessage');
    const submitBtn = document.getElementById('submitBtn');
    const langToggle = document.getElementById('langToggle');
    const menuBtn = document.getElementById('menuBtn');
    const navLinks = document.getElementById('navLinks');

    // 0. Language Handling
    let currentLang = localStorage.getItem('lang') || 'en';
    
    function applyTranslations(lang) {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (translations[lang] && translations[lang][key]) {
                el.innerHTML = translations[lang][key];
            }
        });

        // Specific handling for placeholders
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (translations[lang] && translations[lang][key]) {
                el.placeholder = translations[lang][key];
            }
        });

        // Set directionality
        document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;
        
        // Update toggle text
        if (langToggle) {
            langToggle.innerText = (lang === 'en') ? 'العربية' : 'English';
        }

        // Apply specific Arabic fonts or classes if needed via CSS [dir="rtl"]
    }

    // Initialize translations
    applyTranslations(currentLang);

    if (langToggle) {
        langToggle.addEventListener('click', (e) => {
            e.preventDefault();
            currentLang = (currentLang === 'en') ? 'ar' : 'en';
            localStorage.setItem('lang', currentLang);
            applyTranslations(currentLang);
        });
    }

    // 0.1 Mobile Menu Toggle
    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            const icon = menuBtn.querySelector('i');
            if (navLinks.classList.contains('active')) {
                icon.classList.replace('fa-bars', 'fa-xmark');
            } else {
                icon.classList.replace('fa-xmark', 'fa-bars');
            }
        });

        // Close menu when link is clicked
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                menuBtn.querySelector('i').classList.replace('fa-xmark', 'fa-bars');
            });
        });
    }

    // 1. Sticky Navbar
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // 2. Scroll Reveal Animation
    const revealElements = document.querySelectorAll('.reveal');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });

    revealElements.forEach(el => revealObserver.observe(el));

    // 3. Contact Form Submission
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(contactForm);
            const data = {
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                message: formData.get('message')
            };

            const msgs = {
                en: { success: "Thank you! Your message has been sent successfully.", error: "Something went wrong.", missing: "Please fill in all fields." },
                ar: { success: "شكراً لك! تم إرسال رسالتك بنجاح.", error: "حدث خطأ ما، يرجى المحاولة لاحقاً.", missing: "يرجى ملء جميع الحقول." }
            };

            // Basic Validation
            if (!data.name || !data.phone || !data.message) {
                showStatus(msgs[currentLang].missing, 'error');
                return;
            }

            // Disable button
            submitBtn.disabled = true;
            submitBtn.innerText = currentLang === 'en' ? 'Sending...' : 'جاري الإرسال...';

            try {
                const response = await fetch(`${window.APP_CONFIG.apiUrl}/contact`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                if (response.ok) {
                    showStatus(msgs[currentLang].success, 'success');
                    contactForm.reset();
                } else {
                    showStatus(msgs[currentLang].error, 'error');
                }
            } catch (error) {
                console.error('Error submitting form:', error);
                showStatus(msgs[currentLang].error, 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerText = translations[currentLang].form_submit;
            }
        });
    }

    // 4. Preloader Logic
    window.addEventListener('load', () => {
        const preloader = document.getElementById('preloader');
        if (preloader) {
            preloader.style.opacity = '0';
            setTimeout(() => {
                preloader.style.visibility = 'hidden';
                document.body.classList.remove('loading');
            }, 800);
        }
    });

    // 5. Portfolio Modal Logic
    const modal = document.getElementById('portfolioModal');
    const modalImg = document.getElementById('modalImg');
    const modalCaption = document.getElementById('modalCaption');
    const closeModal = document.querySelector('.close-modal');

    document.querySelectorAll('.portfolio-item').forEach(item => {
        item.addEventListener('click', () => {
            const img = item.querySelector('img');
            const h3 = item.querySelector('h3');
            if (modal && modalImg) {
                modal.style.display = 'block';
                modalImg.src = img.src;
                modalCaption.innerText = h3.innerText;
                document.body.style.overflow = 'hidden'; // Prevent scroll
            }
        });
    });

    if (closeModal) {
        closeModal.addEventListener('click', () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });
    }

    // Close modal on click outside image
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });
    }

    function showStatus(text, type) {
        statusMessage.innerText = text;
        statusMessage.className = `message-status ${type}`;
        statusMessage.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 5000);
    }
});
