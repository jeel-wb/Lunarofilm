/* ==========================================================================
   LUNARO FILMS — CINEMATIC 3D & CASA NOPAL MOTION ENGINE
   Combines Lenis smooth scroll, Curtain Stamp Loader, Hero Cursor Photo Trail,
   Masked Line & Word-Scrub Reveals, Magnetic Buttons, Drifting 3D Polaroid
   Strip, Cursor Hover Preview, Three.js WebGL Bokeh, 3D Tilt & GSAP.
   ========================================================================== */

(function () {
    'use strict';

    var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var TOUCH = window.matchMedia && window.matchMedia('(hover: none)').matches;
    var hasGSAP = typeof window.gsap !== 'undefined';
    var hasST = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
    var lenis = null;

    if (hasST) {
        gsap.registerPlugin(ScrollTrigger);
        gsap.defaults({ ease: 'power3.out' });
    }

    /* ----------------------------------------------------------------------
       1. LENIS SMOOTH SCROLL (CASA NOPAL PATTERN)
       ---------------------------------------------------------------------- */
    function initLenis() {
        if (REDUCED || typeof window.Lenis === 'undefined') return;
        lenis = new Lenis({ lerp: 0.1, smoothWheel: true });

        if (hasST) {
            lenis.on('scroll', ScrollTrigger.update);
        }

        /* Native scroll active — no wheel-hijacking RAF loop needed */

        // Smooth anchor navigation
        document.querySelectorAll('a[href^="#"]').forEach(function (a) {
            a.addEventListener('click', function (e) {
                var id = a.getAttribute('href');
                if (!id || id === '#') return;
                var target = document.querySelector(id);
                if (!target) return;
                e.preventDefault();
                lenis.scrollTo(target, { offset: -72 });
                var navLinks = document.querySelector('.nav-links');
                if (navLinks) navLinks.classList.remove('active');
            });
        });

        // Back-to-top button support
        var backTop = document.querySelector('.back-to-top');
        if (backTop) {
            backTop.addEventListener('click', function (e) {
                e.preventDefault();
                lenis.scrollTo(0);
            });
        }
    }

    /* ----------------------------------------------------------------------
       2. CURTAIN STAMP LOADER (FIRST SESSION VISIT ON HOMEPAGE)
       ---------------------------------------------------------------------- */
    function initLoader() {
        var loader = document.getElementById('lfLoader');
        if (!loader) {
            document.documentElement.classList.add('hero-ready');
            return;
        }
        if (REDUCED) {
            loader.remove();
            document.documentElement.classList.add('hero-ready');
            return;
        }

        requestAnimationFrame(function () {
            loader.classList.add('in');
        });
        setTimeout(function () {
            loader.classList.add('out');
            document.documentElement.classList.add('hero-ready');
            setTimeout(function () { loader.remove(); }, 1000);
        }, 1450);
    }

    /* ----------------------------------------------------------------------
       3. SMOOTH PAGE TRANSITION CURTAIN
       ---------------------------------------------------------------------- */
    var curtain = document.createElement('div');
    curtain.className = 'lf-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);

    window.addEventListener('pageshow', function () {
        curtain.classList.remove('is-active');
    });

    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var link = e.target.closest('a[href]');
        if (!link) return;
        var href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:') ||
            href.startsWith('mailto:') || href.startsWith('tel:') ||
            link.target === '_blank') return;

        if (/\.html(\?|#|$)/i.test(href)) {
            e.preventDefault();
            curtain.classList.add('is-active');
            setTimeout(function () {
                window.location.href = href;
            }, 320);
        }
    });

    /* ----------------------------------------------------------------------
       4. CASA NOPAL HERO CURSOR IMAGE TRAIL ([data-trail])
       ---------------------------------------------------------------------- */
    function initHeroTrail() {
        if (REDUCED || TOUCH) return;
        var trailHost = document.querySelector('[data-trail]');
        if (!trailHost) return;

        var rawList = trailHost.getAttribute('data-trail') || '';
        var srcs = rawList.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        if (!srcs.length) return;

        // Preload trail frames silently
        srcs.forEach(function (src) {
            var pre = new Image();
            pre.src = src;
        });

        var lastX = -999, lastY = -999, idx = 0, activeCount = 0;

        trailHost.addEventListener('pointermove', function (e) {
            if (activeCount > 10) return;
            var dx = e.clientX - lastX;
            var dy = e.clientY - lastY;
            if (Math.hypot(dx, dy) < 92) return;
            lastX = e.clientX;
            lastY = e.clientY;

            var img = document.createElement('img');
            img.className = 'lf-trail-img';
            img.src = srcs[idx++ % srcs.length];
            img.alt = '';
            img.setAttribute('aria-hidden', 'true');
            var rot = (Math.random() - 0.5) * 20;
            img.style.left = e.clientX + 'px';
            img.style.top = e.clientY + 'px';
            img.style.transform = 'translate(-50%, -50%) scale(0.55) rotate(' + rot.toFixed(1) + 'deg)';
            img.style.opacity = '0';
            trailHost.appendChild(img);
            activeCount++;

            if (img.animate) {
                var anim = img.animate([
                    { opacity: 0, transform: 'translate(-50%, -50%) scale(0.55) rotate(' + rot.toFixed(1) + 'deg)' },
                    { opacity: 0.94, transform: 'translate(-50%, -50%) scale(1) rotate(' + (rot * 0.7).toFixed(1) + 'deg)', offset: 0.25 },
                    { opacity: 0, transform: 'translate(-50%, -32%) scale(0.84) rotate(' + (rot * 1.4).toFixed(1) + 'deg)' }
                ], { duration: 860, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
                anim.onfinish = function () {
                    img.remove();
                    activeCount = Math.max(0, activeCount - 1);
                };
            } else {
                setTimeout(function () {
                    img.remove();
                    activeCount = Math.max(0, activeCount - 1);
                }, 800);
            }
        }, { passive: true });
    }

    /* ----------------------------------------------------------------------
       5. MASKED REVEALS, WORD SPLIT & SCROLL-SCRUBBED TEXT ([data-scrub])
       ---------------------------------------------------------------------- */
    function initTextMotion() {
        // Split words for [data-split] and [data-scrub]
        document.querySelectorAll('[data-split], [data-scrub]').forEach(function (el) {
            if (el.dataset.lfSplitDone) return;
            el.dataset.lfSplitDone = '1';
            var nodes = Array.from(el.childNodes);
            var rebuilt = '';
            nodes.forEach(function (node) {
                if (node.nodeType === 3) {
                    var parts = node.textContent.split(/(\s+)/);
                    parts.forEach(function (part) {
                        if (!part) return;
                        if (/^\s+$/.test(part)) {
                            rebuilt += part;
                        } else {
                            rebuilt += '<span class="w">' + part + '</span>';
                        }
                    });
                } else if (node.nodeType === 1) {
                    rebuilt += '<span class="w">' + node.outerHTML + '</span>';
                }
            });
            el.innerHTML = rebuilt;
        });

        // Reveal observer
        var revealNodes = document.querySelectorAll('[data-reveal]');
        if (revealNodes.length) {
            if (REDUCED || !('IntersectionObserver' in window)) {
                revealNodes.forEach(function (n) { n.classList.add('is-in'); });
            } else {
                var io = new IntersectionObserver(function (entries) {
                    entries.forEach(function (en) {
                        if (en.isIntersecting) {
                            en.target.classList.add('is-in');
                            io.unobserve(en.target);
                        }
                    });
                }, { threshold: 0.14, rootMargin: '0px 0px -50px 0px' });
                revealNodes.forEach(function (n) { io.observe(n); });
            }
        }

        // Scroll-lit [data-scrub] words
        var scrubNodes = document.querySelectorAll('[data-scrub]');
        if (scrubNodes.length && !REDUCED) {
            function updateScrub() {
                var vh = window.innerHeight;
                scrubNodes.forEach(function (el) {
                    var r = el.getBoundingClientRect();
                    var p = (vh * 0.85 - r.top) / (vh * 0.55);
                    var clamped = Math.max(0, Math.min(1, p));
                    var words = el.querySelectorAll('.w');
                    var lit = clamped * words.length;
                    words.forEach(function (w, i) {
                        w.style.opacity = i < lit ? '1' : '0.26';
                    });
                });
            }
            window.addEventListener('scroll', updateScrub, { passive: true });
            updateScrub();
        }
    }

    /* ----------------------------------------------------------------------
       6. MAGNETIC BUTTONS ([data-magnetic]) & CURSOR HOVER PREVIEW
       ---------------------------------------------------------------------- */
    function initMagneticAndPreview() {
        if (REDUCED || TOUCH) return;

        document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
            btn.addEventListener('pointermove', function (e) {
                var r = btn.getBoundingClientRect();
                var x = (e.clientX - r.left - r.width / 2) * 0.28;
                var y = (e.clientY - r.top - r.height / 2) * 0.28;
                btn.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0)';
            });
            btn.addEventListener('pointerleave', function () {
                btn.style.transform = '';
            });
        });

        // Floating cursor preview on service cards
        var previewCards = document.querySelectorAll('[data-preview]');
        if (previewCards.length) {
            var previewBox = document.createElement('div');
            previewBox.className = 'lf-cursor-preview';
            previewBox.setAttribute('aria-hidden', 'true');
            var previewImg = document.createElement('img');
            previewImg.alt = '';
            previewBox.appendChild(previewImg);
            document.body.appendChild(previewBox);

            var mx = -999, my = -999, visible = false;

            previewCards.forEach(function (card) {
                card.addEventListener('pointerenter', function () {
                    var src = card.getAttribute('data-preview');
                    if (!src) return;
                    previewImg.src = src;
                    visible = true;
                    previewBox.classList.add('is-visible');
                });
                card.addEventListener('pointermove', function (e) {
                    mx = e.clientX + 22;
                    my = e.clientY - 110;
                    if (mx + 230 > window.innerWidth) mx = e.clientX - 242;
                    if (my < 16) my = e.clientY + 22;
                    previewBox.style.transform = 'translate3d(' + mx + 'px, ' + my + 'px, 0) scale(1)';
                }, { passive: true });
                card.addEventListener('pointerleave', function () {
                    visible = false;
                    previewBox.classList.remove('is-visible');
                    previewBox.style.transform = 'translate3d(' + mx + 'px, ' + my + 'px, 0) scale(0.86)';
                });
            });
        }
    }

    /* ----------------------------------------------------------------------
       8. THREE.JS WEBGL CINEMATIC GOLD BOKEH FIELD (DESKTOP HERO ONLY)
       ---------------------------------------------------------------------- */
    function initHeroWebGL() {
        if (REDUCED || TOUCH || window.innerWidth < 768) return;
        if (typeof window.THREE === 'undefined') return;

        var hero = document.querySelector('.hero');
        if (!hero) return;

        var renderer, scene, camera, points, geometry, material, bokehTex;
        var rafId = null;
        var isVisible = true;
        var mouseX = 0, mouseY = 0;
        var targetX = 0, targetY = 0;

        try {
            var canvas = document.createElement('canvas');
            canvas.className = 'lf-webgl-canvas';
            canvas.setAttribute('aria-hidden', 'true');
            hero.appendChild(canvas);

            renderer = new THREE.WebGLRenderer({
                canvas: canvas,
                alpha: true,
                antialias: false,
                powerPreference: 'high-performance'
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
            renderer.setSize(hero.clientWidth, hero.clientHeight, false);

            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(45, hero.clientWidth / Math.max(1, hero.clientHeight), 0.1, 100);
            camera.position.z = 12;

            var texCanvas = document.createElement('canvas');
            texCanvas.width = 64;
            texCanvas.height = 64;
            var ctx = texCanvas.getContext('2d');
            var grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, 'rgba(255, 244, 220, 0.95)');
            grad.addColorStop(0.35, 'rgba(210, 180, 140, 0.55)');
            grad.addColorStop(1, 'rgba(197, 160, 89, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 64, 64);
            bokehTex = new THREE.CanvasTexture(texCanvas);

            var count = 52;
            var positions = new Float32Array(count * 3);
            var speeds = new Float32Array(count);

            for (var i = 0; i < count; i++) {
                positions[i * 3] = (Math.random() - 0.5) * 20;
                positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
                speeds[i] = 0.25 + Math.random() * 0.65;
            }

            geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            material = new THREE.PointsMaterial({
                size: 0.95,
                map: bokehTex,
                transparent: true,
                opacity: 0.72,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            points = new THREE.Points(geometry, material);
            scene.add(points);

            hero.addEventListener('pointermove', function (e) {
                var rect = hero.getBoundingClientRect();
                mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 1.6;
                mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * -1.1;
            }, { passive: true });

            var clock = new THREE.Clock();
            function animate() {
                if (!isVisible) {
                    rafId = null;
                    return;
                }
                rafId = requestAnimationFrame(animate);
                var dt = Math.min(clock.getDelta(), 0.05);
                var posArr = geometry.attributes.position.array;

                for (var j = 0; j < count; j++) {
                    var idx = j * 3 + 1;
                    posArr[idx] += speeds[j] * dt * 0.45;
                    if (posArr[idx] > 6.5) posArr[idx] = -6.5;
                }
                geometry.attributes.position.needsUpdate = true;

                targetX += (mouseX - targetX) * 0.04;
                targetY += (mouseY - targetY) * 0.04;
                points.rotation.y = targetX * 0.14;
                points.rotation.x = targetY * 0.1;

                renderer.render(scene, camera);
            }

            if ('IntersectionObserver' in window) {
                var io = new IntersectionObserver(function (entries) {
                    isVisible = entries[0].isIntersecting;
                    if (isVisible && !rafId) animate();
                }, { threshold: 0.05 });
                io.observe(hero);
            }

            var resizeTimer;
            window.addEventListener('resize', function () {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(function () {
                    if (!renderer || !hero) return;
                    var w = hero.clientWidth;
                    var h = Math.max(1, hero.clientHeight);
                    camera.aspect = w / h;
                    camera.updateProjectionMatrix();
                    renderer.setSize(w, h, false);
                }, 150);
            });

            window.addEventListener('pagehide', function () {
                if (rafId) cancelAnimationFrame(rafId);
                if (geometry) geometry.dispose();
                if (material) material.dispose();
                if (bokehTex) bokehTex.dispose();
                if (renderer) renderer.dispose();
            });

            animate();
        } catch (err) {
            // WebGL unavailable — fail silently
        }
    }

    /* ----------------------------------------------------------------------
       9. PREMIUM 3D CARD TILT & SPECULAR GLARE
       ---------------------------------------------------------------------- */
    function init3DTilt() {
        if (REDUCED || TOUCH) return;

        var tiltNodes = document.querySelectorAll('[data-tilt-3d]');
        tiltNodes.forEach(function (el) {
            if (!el.querySelector('.lf-glare')) {
                var glare = document.createElement('span');
                glare.className = 'lf-glare';
                glare.setAttribute('aria-hidden', 'true');
                el.appendChild(glare);
            }

            var maxTilt = parseFloat(el.getAttribute('data-tilt-max')) || 6;
            var rxTo = hasGSAP ? gsap.quickTo(el, 'rotationX', { duration: 0.55, ease: 'power3.out' }) : null;
            var ryTo = hasGSAP ? gsap.quickTo(el, 'rotationY', { duration: 0.55, ease: 'power3.out' }) : null;
            var yTo  = hasGSAP ? gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3.out' }) : null;

            el.addEventListener('pointermove', function (e) {
                if (el.classList.contains('form-card-3d') &&
                    document.activeElement &&
                    el.contains(document.activeElement) &&
                    /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
                    return;
                }

                var rect = el.getBoundingClientRect();
                var px = (e.clientX - rect.left) / rect.width;
                var py = (e.clientY - rect.top) / rect.height;
                var rotY = (px - 0.5) * maxTilt * 2;
                var rotX = (0.5 - py) * maxTilt * 2;

                el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
                el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');

                if (hasGSAP) {
                    gsap.set(el, { transformPerspective: 1000 });
                    rxTo(rotX);
                    ryTo(rotY);
                    yTo(-4);
                } else {
                    el.style.transform = 'perspective(1000px) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) translateY(-4px)';
                }
            }, { passive: true });

            el.addEventListener('pointerleave', function () {
                if (hasGSAP) {
                    rxTo(0);
                    ryTo(0);
                    yTo(0);
                } else {
                    el.style.transform = '';
                }
            });
        });

        // Mouse parallax on 3D hero video/cinema card (all 4 service pages)
        var heroVideoCard = document.querySelector('.video-card-3d');
        var heroContainer = document.querySelector('.hero-container');
        if (heroVideoCard && heroContainer) {
            var baseRy = window.innerWidth > 1024 ? -12 : 0;
            var baseRx = window.innerWidth > 1024 ? 4 : 5;
            var cardRx = hasGSAP ? gsap.quickTo(heroVideoCard, 'rotationX', { duration: 0.7, ease: 'power3.out' }) : null;
            var cardRy = hasGSAP ? gsap.quickTo(heroVideoCard, 'rotationY', { duration: 0.7, ease: 'power3.out' }) : null;

            heroContainer.addEventListener('pointermove', function (e) {
                var rect = heroContainer.getBoundingClientRect();
                var nx = (e.clientX - rect.left) / rect.width - 0.5;
                var ny = (e.clientY - rect.top) / rect.height - 0.5;
                if (hasGSAP) {
                    cardRy(baseRy + nx * 9);
                    cardRx(baseRx - ny * 7);
                }
            }, { passive: true });

            heroContainer.addEventListener('pointerleave', function () {
                if (hasGSAP) {
                    cardRy(baseRy);
                    cardRx(baseRx);
                }
            });
        }
    }

    /* ----------------------------------------------------------------------
       10. GSAP SCROLL-TRIGGERED CINEMATIC ANIMATIONS
       ---------------------------------------------------------------------- */
    function initScrollAnimations() {
        if (REDUCED || !hasST) return;

        var slider = document.querySelector('.hero .slider');
        if (slider) {
            gsap.to(slider, {
                yPercent: 10,
                scale: 1.04,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.hero',
                    start: 'top top',
                    end: 'bottom top',
                    scrub: true
                }
            });
        }

        var aboutImg = document.querySelector('.about-img');
        var aboutText = document.querySelector('.about-text');
        if (aboutImg && aboutText) {
            gsap.from(aboutImg, {
                clipPath: 'inset(12% 0% 12% 0% round 15px)',
                scale: 0.94,
                opacity: 0,
                duration: 1.15,
                ease: 'expo.out',
                scrollTrigger: { trigger: '.about', start: 'top 82%', once: true }
            });
        }

        var serviceCards = document.querySelectorAll('.service-card');
        if (serviceCards.length) {
            gsap.from(serviceCards, {
                y: 36,
                rotationX: 7,
                opacity: 0,
                duration: 0.85,
                stagger: 0.12,
                transformPerspective: 900,
                clearProps: 'transform,opacity',
                scrollTrigger: { trigger: '.service-grid', start: 'top 84%', once: true }
            });
        }

        var testimonials = document.querySelectorAll('.testimonial-card');
        if (testimonials.length) {
            gsap.from(testimonials, {
                y: 30,
                opacity: 0,
                duration: 0.85,
                stagger: 0.14,
                clearProps: 'transform,opacity',
                scrollTrigger: { trigger: '.testimonial-section', start: 'top 82%', once: true }
            });
        }

        var contactFlex = document.querySelector('.contact-flex');
        if (contactFlex) {
            gsap.from(contactFlex, {
                y: 34,
                opacity: 0,
                duration: 0.95,
                clearProps: 'transform,opacity',
                scrollTrigger: { trigger: '.contact-details-section', start: 'top 84%', once: true }
            });
        }

        var photoItems = document.querySelectorAll('.photo-item');
        if (photoItems.length && 'IntersectionObserver' in window) {
            var photoIO = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        gsap.fromTo(entry.target,
                            { opacity: 0.4, y: 18 },
                            { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', clearProps: 'transform,opacity' }
                        );
                        photoIO.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '140px 0px', threshold: 0.02 });
            photoItems.forEach(function (item) { photoIO.observe(item); });
        }

        var videoCards = document.querySelectorAll('.video-card');
        if (videoCards.length) {
            gsap.set(videoCards, { opacity: 0, y: 34, rotationX: 6, transformPerspective: 900 });
            ScrollTrigger.batch(videoCards, {
                start: 'top 88%',
                once: true,
                onEnter: function (batch) {
                    gsap.to(batch, {
                        opacity: 1,
                        y: 0,
                        rotationX: 0,
                        duration: 0.85,
                        stagger: 0.12,
                        ease: 'power3.out',
                        clearProps: 'transform'
                    });
                }
            });
        }

        var bookHeader = document.querySelector('.page-header');
        var formCard = document.querySelector('.form-card-3d');
        if (bookHeader && formCard) {
            gsap.from(bookHeader.children, {
                y: 22,
                opacity: 0,
                duration: 0.85,
                stagger: 0.1
            });
            gsap.from(formCard, {
                y: 35,
                opacity: 0,
                duration: 0.95,
                delay: 0.2,
                clearProps: 'transform'
            });
        }

        window.addEventListener('load', function () {
            ScrollTrigger.refresh();
        });

        var stTimer;
        window.addEventListener('resize', function () {
            clearTimeout(stTimer);
            stTimer = setTimeout(function () {
                ScrollTrigger.refresh();
            }, 200);
        });
    }

    /* ----------------------------------------------------------------------
       BOOT
       ---------------------------------------------------------------------- */
    function boot() {
        initLoader();
        initLenis();
        initHeroTrail();
        initTextMotion();
        initMagneticAndPreview();
        initHeroWebGL();
        init3DTilt();
        initScrollAnimations();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
