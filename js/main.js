
// Lio B Studios - Landing Page JavaScript
// Light Green Theme

document.addEventListener('DOMContentLoaded', function() {
    // ============================================
    // CACHED ELEMENTS
    // ============================================
    const header = document.getElementById('header');
    const menuToggle = document.getElementById('menu-toggle');
    const nav = document.getElementById('nav');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    // ============================================
    // SHARED SCROLL SCHEDULER
    // All scroll-driven effects run in one rAF pass
    // instead of four independent listeners/frames.
    // ============================================
    const scrollTasks = [];
    let scrollTicking = false;

    function scheduleScrollWork() {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(function() {
            const scrollY = window.pageYOffset;
            const viewportHeight = window.innerHeight;
            for (let i = 0; i < scrollTasks.length; i++) {
                scrollTasks[i](scrollY, viewportHeight);
            }
            scrollTicking = false;
        });
    }

    window.addEventListener('scroll', scheduleScrollWork, { passive: true });

    // ============================================
    // MOBILE MENU
    // ============================================
    if (menuToggle && nav) {
        menuToggle.addEventListener('click', function() {
            const isOpen = nav.classList.toggle('active');
            menuToggle.classList.toggle('active', isOpen);
            if (header) header.classList.toggle('nav-open', isOpen);
            document.body.style.overflow = isOpen ? 'hidden' : '';
            menuToggle.setAttribute('aria-expanded', isOpen);
        });

        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                nav.classList.remove('active');
                menuToggle.classList.remove('active');
                if (header) header.classList.remove('nav-open');
                document.body.style.overflow = '';
            });
        });
    }

    // ============================================
    // HEADER SCROLL EFFECT
    // ============================================
    if (header) {
        scrollTasks.push(function(scrollY) {
            header.classList.toggle('scrolled', scrollY > 80);
        });
    }

    // ============================================
    // SMOOTH SCROLL
    // ============================================
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ============================================
    // SCROLL REVEAL ANIMATION
    // ============================================
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -60px 0px'
    });

    document.querySelectorAll('.reveal').forEach(el => {
        revealObserver.observe(el);
    });

    // ============================================
    // PARALLAX EFFECT ON HERO
    // ============================================
    const heroBg = document.querySelector('.hero-bg-img');

    if (heroBg) {
        scrollTasks.push(function(scrollY, viewportHeight) {
            if (scrollY < viewportHeight) {
                heroBg.style.transform = 'translateY(' + (scrollY * 0.3) + 'px) scale(1.1)';
            }
        });
    }

    // ============================================
    // LIGHTBOX FOR GALLERY
    // El HTML usa .galeria-item; .gallery-item se
    // mantiene por compatibilidad con versiones previas.
    // ============================================
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxClose = document.getElementById('lightbox-close');

    function closeLightbox() {
        if (!lightbox) return;
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }

    const galleryItems = document.querySelectorAll('.gallery-item, .galeria-item');

    galleryItems.forEach(item => {
        item.addEventListener('click', function() {
            const img = this.querySelector('img');
            if (img && lightbox && lightboxImg) {
                lightboxImg.src = img.src;
                lightboxImg.alt = img.alt;
                lightbox.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        });
    });

    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }

    if (lightbox) {
        lightbox.addEventListener('click', function(e) {
            if (e.target === lightbox) closeLightbox();
        });
    }

    // Close lightbox with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && lightbox && lightbox.classList.contains('active')) {
            closeLightbox();
        }
    });

    // ============================================
    // ACTIVE NAV LINK ON SCROLL
    // Section geometry is cached and only recomputed
    // on resize/load, not on every animation frame.
    // ============================================
    let sectionBounds = [];

    function cacheSectionBounds() {
        sectionBounds = Array.prototype.map.call(sections, function(section) {
            return {
                id: section.getAttribute('id'),
                top: section.offsetTop,
                height: section.clientHeight
            };
        });
    }

    function updateActiveNav(scrollY) {
        const scrollPosition = scrollY + 150;
        let current = '';

        for (let i = 0; i < sectionBounds.length; i++) {
            const bounds = sectionBounds[i];
            if (scrollPosition >= bounds.top && scrollPosition < bounds.top + bounds.height) {
                current = bounds.id;
            }
        }

        navLinks.forEach(function(link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + current);
        });
    }

    if (sections.length) {
        cacheSectionBounds();
        scrollTasks.push(updateActiveNav);
        window.addEventListener('resize', function() {
            cacheSectionBounds();
            scheduleScrollWork();
        }, { passive: true });
        window.addEventListener('load', function() {
            cacheSectionBounds();
            scheduleScrollWork();
        }, { once: true });
    }

    // ============================================
    // TYPED EFFECT FOR HERO TAGLINE
    // ============================================
    const tagline = document.querySelector('.hero-tagline');
    if (tagline) {
        const text = tagline.textContent;
        tagline.textContent = '';
        tagline.style.borderRight = '2px solid var(--verde-lima)';

        let i = 0;
        const typeWriter = function() {
            if (i < text.length) {
                tagline.textContent += text.charAt(i);
                i++;
                setTimeout(typeWriter, 80);
            } else {
                setTimeout(function() {
                    tagline.style.borderRight = 'none';
                }, 1000);
            }
        };

        // Start typing after hero animation
        setTimeout(typeWriter, 1200);
    }

    // ============================================
    // VIDEO PLAYER
    // ============================================
    const mainVideo = document.getElementById('main-video');

    if (mainVideo) {
        mainVideo.addEventListener('click', function() {
            if (this.paused) {
                this.play().catch(function(err) {
                    console.warn('Video playback failed:', err.message);
                });
            } else {
                this.pause();
            }
        });

        mainVideo.addEventListener('error', function(e) {
            const error = e.target.error;
            if (error) {
                console.warn('Video error:', error.code, error.message);
            }
        }, true);
    }

    // ============================================
    // SMOOTH REVEAL FOR TIMELINE ITEMS
    // ============================================
    const timelineItems = document.querySelectorAll('.timeline-item');

    const timelineObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                timelineObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.2,
        rootMargin: '0px 0px -50px 0px'
    });

    timelineItems.forEach(item => {
        timelineObserver.observe(item);
    });

    // ============================================
    // PARALLAX FOR GALLERY ITEMS
    // Rect reads are batched before style writes so
    // the browser is not forced into sync layouts.
    // ============================================
    if (galleryItems.length) {
        const parallaxData = [];

        scrollTasks.push(function(scrollY, viewportHeight) {
            parallaxData.length = 0;

            for (let i = 0; i < galleryItems.length; i++) {
                const item = galleryItems[i];
                const rect = item.getBoundingClientRect();
                if (rect.top < viewportHeight && rect.bottom > 0) {
                    parallaxData.push({
                        el: item,
                        percent: (viewportHeight - rect.top) / (viewportHeight + rect.height)
                    });
                }
            }

            for (let i = 0; i < parallaxData.length; i++) {
                const data = parallaxData[i];
                data.el.style.transform = 'translateY(' + ((data.percent - 0.5) * 20) + 'px)';
            }
        });
    }

    // ============================================
    // STAR RATING (Estético)
    // ============================================
    const stars = document.querySelectorAll('.star');
    const ratingText = document.getElementById('rating-text');
    const ratings = ['Mala', 'Regular', 'Buena', 'Muy buena', '¡Excelente!'];

    if (stars.length > 0) {
        stars.forEach(star => {
            star.addEventListener('click', function() {
                const currentRating = parseInt(this.getAttribute('data-rating'));
                stars.forEach(s => {
                    s.classList.toggle('active', parseInt(s.getAttribute('data-rating')) <= currentRating);
                });
                if (ratingText) {
                    ratingText.textContent = ratings[currentRating - 1];
                }
            });

            star.addEventListener('mouseenter', function() {
                const hoverRating = parseInt(this.getAttribute('data-rating'));
                stars.forEach(s => {
                    const on = parseInt(s.getAttribute('data-rating')) <= hoverRating;
                    s.style.color = on ? 'var(--verde-lima)' : '#ddd';
                    s.style.transform = on ? 'scale(1.2)' : 'scale(1)';
                });
            });

            star.addEventListener('mouseleave', function() {
                stars.forEach(s => {
                    const on = s.classList.contains('active');
                    s.style.color = on ? 'var(--verde-lima)' : '#ddd';
                    s.style.transform = on ? 'scale(1.15)' : 'scale(1)';
                });
            });
        });
    }
});
