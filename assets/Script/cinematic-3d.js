/* ==========================================================================
   LUNARO FILMS — MASTER CORRECTED MOTION & 3D SPATIAL ENGINE
   Key Guarantees:
     1. NATIVE BROWSER SCROLLING (Lenis removed — 0ms scroll delay)
     2. Preloaded & decoded hero transitions (zero blank/black frames)
     3. Genuine Three.js WebGL 3D Photographic Exhibition with custom GLSL
        shader, direct forward/reverse scroll camera flight, interactive
        Prev/Next + keyboard controls (Sony Walkman-inspired), and CSS 3D fallback
     4. Offscreen WebGL rendering suspension for smooth performance
     5. Zero faded/unreadable body paragraphs
     6. Unified accessible gallery & lightbox engine (supports multiple
        independent galleries on the same page, e.g., Wedding + Mohit & Alpha)
   ========================================================================== */
(function () {
    'use strict';

    var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var TOUCH = window.matchMedia && (window.matchMedia('(hover: none)').matches || window.matchMedia('(pointer: coarse)').matches);
    var hasGSAP = typeof window.gsap !== 'undefined';
    var hasST = hasGSAP && typeof window.ScrollTrigger !== 'undefined';

    if (hasST) {
        gsap.registerPlugin(ScrollTrigger);
    }

    /* ----------------------------------------------------------------------
       1. NATIVE ANCHOR SCROLLING (NO WHEEL HIJACKING OR INPUT LAG)
       ---------------------------------------------------------------------- */
    function initAnchorNav() {
        document.querySelectorAll('a[href^="#"]').forEach(function (a) {
            a.addEventListener('click', function (e) {
                var id = a.getAttribute('href');
                if (!id || id === '#') return;
                var target = document.querySelector(id);
                if (!target) return;
                e.preventDefault();
                target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
                var navLinks = document.querySelector('.nav-links');
                if (navLinks) navLinks.classList.remove('active');
            });
        });
    }

    /* ----------------------------------------------------------------------
       2. PRELOADED & DECODED CINEMATIC HERO CAROUSEL (ZERO BLANK FRAMES)
       ---------------------------------------------------------------------- */
    function initHero() {
        var hero = document.getElementById('lfHero');
        if (!hero) return;

        var slides = Array.from(hero.querySelectorAll('.lf-hero-slide'));
        var dots = Array.from(hero.querySelectorAll('.lf-hero-dot'));
        var kickerEl = document.getElementById('lfHeroKicker');
        var scriptEl = document.getElementById('lfHeroScript');
        var titleEl = document.getElementById('lfHeroTitle');
        var subEl = document.getElementById('lfHeroSub');
        var ctaEl = document.getElementById('lfHeroCta');

        var current = 0;
        var timer = null;
        var switching = false;

        function ensureSlideLoaded(slide, callback) {
            var img = slide.querySelector('img');
            if (!img) return callback();
            if (img.dataset.src && !img.src) {
                img.src = img.dataset.src;
            }
            if (img.complete && img.naturalWidth > 0) {
                if (img.decode) {
                    img.decode().then(callback).catch(callback);
                } else {
                    callback();
                }
            } else {
                var done = false;
                var finish = function () {
                    if (done) return;
                    done = true;
                    callback();
                };
                img.addEventListener('load', finish, { once: true });
                img.addEventListener('error', finish, { once: true });
                setTimeout(finish, 2200);
            }
        }

        function preloadNext(idx) {
            var nextSlide = slides[(idx + 1) % slides.length];
            if (!nextSlide) return;
            var img = nextSlide.querySelector('img');
            if (img && img.dataset.src && !img.src) {
                img.src = img.dataset.src;
            }
        }

        function applySlide(idx) {
            current = (idx + slides.length) % slides.length;
            slides.forEach(function (s, i) {
                s.classList.toggle('is-active', i === current);
            });
            dots.forEach(function (d, i) {
                d.classList.toggle('is-active', i === current);
                d.setAttribute('aria-selected', i === current ? 'true' : 'false');
            });

            var active = slides[current];
            if (kickerEl) kickerEl.textContent = active.dataset.kicker || '';
            if (scriptEl) {
                scriptEl.textContent = active.dataset.script || '';
                scriptEl.style.display = active.dataset.script ? 'block' : 'none';
            }
            if (titleEl) titleEl.textContent = active.dataset.title || '';
            if (subEl) subEl.textContent = active.dataset.desc || '';
            if (ctaEl) {
                ctaEl.href = active.dataset.href || '#services';
                ctaEl.querySelector('span').textContent = active.dataset.cta || 'Explore';
            }
            preloadNext(current);
        }

        function goToSlide(idx) {
            var targetIdx = (idx + slides.length) % slides.length;
            if (targetIdx === current || switching) return;
            switching = true;
            ensureSlideLoaded(slides[targetIdx], function () {
                applySlide(targetIdx);
                switching = false;
            });
        }

        dots.forEach(function (dot, i) {
            dot.addEventListener('click', function () {
                goToSlide(i);
                resetTimer();
            });
        });

        function resetTimer() {
            if (timer) clearInterval(timer);
            if (!REDUCED) {
                timer = setInterval(function () { goToSlide(current + 1); }, 5600);
            }
        }

        applySlide(0);
        resetTimer();
    }

    /* ----------------------------------------------------------------------
       3. GENUINE THREE.JS WEBGL 3D PHOTOGRAPHIC EXHIBITION
          - Custom lightweight GLSL shader (warm editorial vignette, zero face distortion)
          - Real 3D Z-axis depth planes & PerspectiveCamera flight
          - Responds directly to forward AND reverse native scroll (zero lag)
          - Interactive Prev / Next buttons + Keyboard Arrow navigation
          - Pauses rendering completely when offscreen
       ---------------------------------------------------------------------- */
    function initWebGLExhibition() {
        var stage = document.getElementById('lfWebglStage');
        var canvas = document.getElementById('lfWebglCanvas');
        if (!stage || !canvas || REDUCED || typeof window.THREE === 'undefined') return;

        var renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        } catch (err) {
            return; // CSS 3D fallback remains active
        }

        stage.classList.add('has-webgl');
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(40, stage.clientWidth / Math.max(stage.clientHeight, 1), 0.1, 80);
        camera.position.set(0, 0, 9.6);

        var opt = (window.LUNARO_PHOTOS && window.LUNARO_PHOTOS.opt) ? window.LUNARO_PHOTOS.opt : function (u) { return u; };

        // 100% authentic Lunaro Films photographs (zero reference-only images)
        var frames = [
            { title: 'Royal Mandap — Wedding Collection II', url: opt('https://res.cloudinary.com/dgt2qa9fm/image/upload/v1796931318/LFP00812_silb3z.jpg', 768), x: -5.2, y: 0.12, z: -1.8, ry: 0.34, w: 3.0, h: 2.1 },
            { title: 'Editorial Portrait — Wedding Collection I', url: opt('https://res.cloudinary.com/dgt2qa9fm/image/upload/v1796931226/LF_109_tkiq3m.jpg', 768), x: -2.4, y: -0.15, z: 0.9, ry: 0.16, w: 2.1, h: 2.85 },
            { title: 'Bridal Craftsmanship — Wedding Collection II', url: opt('https://res.cloudinary.com/dgt2qa9fm/image/upload/v1796931247/8F4A3105_vzemu1.jpg', 768), x: 0.35, y: 0.22, z: 2.1, ry: 0.0, w: 3.1, h: 2.05 },
            { title: 'Mohit & Alpha — Sangeet Night', url: opt('https://res.cloudinary.com/dgt2qa9fm/image/upload/v1796931687/LFP09393_au1l0k.jpg', 768), x: 3.05, y: -0.12, z: 0.65, ry: -0.18, w: 2.1, h: 2.85 },
            { title: 'Vikas & Rinkal — Couple Story', url: opt('https://res.cloudinary.com/dgt2qa9fm/image/upload/v1796931461/01.jpg_jqis2e.jpg', 768), x: 5.55, y: 0.14, z: -1.6, ry: -0.34, w: 2.2, h: 2.75 }
        ];

        var vertexShader = [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
        ].join('\n');

        // Clean editorial GLSL fragment shader — subtle warm edge vignette, zero face distortion
        var fragmentShader = [
            'uniform sampler2D uMap;',
            'uniform float uHasMap;',
            'uniform float uFocus;',
            'varying vec2 vUv;',
            'void main() {',
            '  vec3 base = vec3(0.93, 0.89, 0.84);',
            '  if (uHasMap > 0.5) {',
            '    vec4 tex = texture2D(uMap, vUv);',
            '    float d = distance(vUv, vec2(0.5));',
            '    float vig = smoothstep(0.95, 0.35, d);',
            '    vec3 col = mix(tex.rgb * 0.88, tex.rgb, vig);',
            '    col = mix(col * 0.92, col, uFocus);',
            '    gl_FragColor = vec4(col, 1.0);',
            '  } else {',
            '    gl_FragColor = vec4(base, 1.0);',
            '  }',
            '}'
        ].join('\n');

        var loader = new THREE.TextureLoader();
        loader.setCrossOrigin('anonymous');

        var group = new THREE.Group();
        scene.add(group);
        var frameMat = new THREE.MeshBasicMaterial({ color: 0xfdfcf8 });
        var borderMat = new THREE.MeshBasicMaterial({ color: 0xd2b48c });
        var meshes = [];
        var disposables = [frameMat, borderMat];

        frames.forEach(function (cfg) {
            var holder = new THREE.Group();
            holder.position.set(cfg.x, cfg.y, cfg.z);
            holder.rotation.y = cfg.ry;
            holder.userData = cfg;

            var matGeo = new THREE.PlaneGeometry(cfg.w + 0.16, cfg.h + 0.16);
            var matMesh = new THREE.Mesh(matGeo, frameMat);
            matMesh.position.z = -0.02;
            holder.add(matMesh);

            var edgeGeo = new THREE.PlaneGeometry(cfg.w + 0.2, cfg.h + 0.2);
            var edgeMesh = new THREE.Mesh(edgeGeo, borderMat);
            edgeMesh.position.z = -0.035;
            holder.add(edgeMesh);

            var shaderMat = new THREE.ShaderMaterial({
                vertexShader: vertexShader,
                fragmentShader: fragmentShader,
                uniforms: {
                    uMap: { value: null },
                    uHasMap: { value: 0.0 },
                    uFocus: { value: 0.85 }
                }
            });
            var photoGeo = new THREE.PlaneGeometry(cfg.w, cfg.h);
            var photoMesh = new THREE.Mesh(photoGeo, shaderMat);
            holder.add(photoMesh);
            holder.userData.shaderMat = shaderMat;

            loader.load(cfg.url, function (tex) {
                tex.minFilter = THREE.LinearFilter;
                tex.magFilter = THREE.LinearFilter;
                shaderMat.uniforms.uMap.value = tex;
                shaderMat.uniforms.uHasMap.value = 1.0;
                disposables.push(tex);
                needsRender = true;
            });

            disposables.push(matGeo, edgeGeo, photoGeo, shaderMat);
            group.add(holder);
            meshes.push(holder);
        });

        var scrollProgress = 0.5;
        var activeChapter = 2;
        var manualOffset = 0;
        var pointerX = 0, pointerY = 0;
        var inView = false;
        var needsRender = true;
        var rafId = null;

        var statusEl = document.getElementById('lfExhStatus');
        var prevBtn = document.getElementById('lfExhPrev');
        var nextBtn = document.getElementById('lfExhNext');

        function updateStatus(idx) {
            activeChapter = Math.max(0, Math.min(frames.length - 1, idx));
            if (statusEl) {
                statusEl.textContent = '0' + (activeChapter + 1) + ' / 0' + frames.length + ' — ' + frames[activeChapter].title;
            }
        }
        updateStatus(2);

        function focusChapter(idx) {
            updateStatus((idx + frames.length) % frames.length);
            manualOffset = frames[activeChapter].x;
            needsRender = true;
            startLoop();
        }

        if (prevBtn) prevBtn.addEventListener('click', function () { focusChapter(activeChapter - 1); });
        if (nextBtn) nextBtn.addEventListener('click', function () { focusChapter(activeChapter + 1); });

        stage.setAttribute('tabindex', '0');
        stage.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); focusChapter(activeChapter + 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); focusChapter(activeChapter - 1); }
        });

        // Direct native scroll synchronization (forward AND reverse)
        function syncScroll() {
            var r = stage.getBoundingClientRect();
            var vh = window.innerHeight || 900;
            var p = (vh - r.top) / (vh + r.height);
            scrollProgress = Math.max(0, Math.min(1, p));
            manualOffset = 0; // Resume scroll-driven camera journey
            var mappedIdx = Math.min(frames.length - 1, Math.floor(scrollProgress * frames.length));
            updateStatus(mappedIdx);
            needsRender = true;
            if (inView) startLoop();
        }
        window.addEventListener('scroll', syncScroll, { passive: true });

        if (!TOUCH) {
            stage.addEventListener('pointermove', function (e) {
                var r = stage.getBoundingClientRect();
                pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
                pointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
                needsRender = true;
                if (inView) startLoop();
            }, { passive: true });
            stage.addEventListener('pointerleave', function () {
                pointerX = 0; pointerY = 0;
                needsRender = true;
            });
        }

        function resize() {
            var w = stage.clientWidth || window.innerWidth;
            var h = stage.clientHeight || 460;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
            needsRender = true;
            if (inView) startLoop();
        }
        resize();
        window.addEventListener('resize', resize);

        function renderFrame() {
            rafId = null;
            if (!inView) return;

            var targetX = manualOffset !== 0 ? manualOffset : ((scrollProgress - 0.5) * 9.2 + pointerX * 0.55);
            var targetY = -pointerY * 0.25;
            var targetZ = 9.8 - Math.sin(scrollProgress * Math.PI) * 2.4;

            var dx = targetX - camera.position.x;
            var dy = targetY - camera.position.y;
            var dz = targetZ - camera.position.z;

            camera.position.x += dx * 0.16;
            camera.position.y += dy * 0.16;
            camera.position.z += dz * 0.16;
            camera.lookAt(camera.position.x * 0.45, 0, 0);

            meshes.forEach(function (m, i) {
                var focus = i === activeChapter ? 1.0 : 0.72;
                m.userData.shaderMat.uniforms.uFocus.value = focus;
            });

            renderer.render(scene, camera);

            if (Math.abs(dx) > 0.006 || Math.abs(dy) > 0.006 || Math.abs(dz) > 0.006 || needsRender) {
                needsRender = false;
                rafId = requestAnimationFrame(renderFrame);
            }
        }

        function startLoop() {
            if (!rafId && inView) {
                rafId = requestAnimationFrame(renderFrame);
            }
        }

        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                inView = entries[0].isIntersecting;
                if (inView) {
                    syncScroll();
                    startLoop();
                } else if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
            }, { rootMargin: '80px 0px' });
            io.observe(stage);
        } else {
            inView = true;
            syncScroll();
            startLoop();
        }

        window.addEventListener('beforeunload', function () {
            disposables.forEach(function (d) { if (d && d.dispose) d.dispose(); });
            renderer.dispose();
        });
    }

    /* ----------------------------------------------------------------------
       4. RESTRAINED HEADING REVEALS (NEVER HIDES BODY TEXT)
       ---------------------------------------------------------------------- */
    function initReveals() {
        if (REDUCED || !('IntersectionObserver' in window)) return;
        document.documentElement.classList.add('lf-reveal-ready');
        var nodes = document.querySelectorAll('[data-reveal]');
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) {
                    en.target.classList.add('is-in');
                    io.unobserve(en.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
        nodes.forEach(function (n) { io.observe(n); });
    }

    /* ----------------------------------------------------------------------
       5. SUBPAGE 3D VIDEO CARD POINTER PERSPECTIVE
       ---------------------------------------------------------------------- */
    function initSubpage3DCard() {
        if (REDUCED || TOUCH || !hasGSAP) return;
        var heroVideoCard = document.querySelector('.video-card-3d');
        var heroContainer = document.querySelector('.hero-container');
        if (!heroVideoCard || !heroContainer) return;

        var baseRy = window.innerWidth > 1024 ? -12 : 0;
        var baseRx = window.innerWidth > 1024 ? 4 : 5;
        var cardRx = gsap.quickTo(heroVideoCard, 'rotationX', { duration: 0.5, ease: 'power3.out' });
        var cardRy = gsap.quickTo(heroVideoCard, 'rotationY', { duration: 0.5, ease: 'power3.out' });

        heroContainer.addEventListener('pointermove', function (e) {
            var rect = heroContainer.getBoundingClientRect();
            var nx = (e.clientX - rect.left) / rect.width - 0.5;
            var ny = (e.clientY - rect.top) / rect.height - 0.5;
            cardRy(baseRy + nx * 9);
            cardRx(baseRx - ny * 7);
        }, { passive: true });
        heroContainer.addEventListener('pointerleave', function () {
            cardRy(baseRy); cardRx(baseRx);
        });
    }

    /* ----------------------------------------------------------------------
       6. UNIFIED ACCESSIBLE LIGHTBOX & MULTI-INSTANCE GALLERY ENGINE
       ---------------------------------------------------------------------- */
    var lbState = { images: [], title: '', index: 0, lastFocus: null };

    function ensureLightboxMeta() {
        var lb = document.getElementById('lightbox');
        if (!lb) return;
        if (!lb.querySelector('.lf-lb-meta')) {
            var meta = document.createElement('div');
            meta.className = 'lf-lb-meta';
            meta.innerHTML = '<span id="lfLbTitle"></span><span id="lfLbCounter"></span>';
            lb.appendChild(meta);
        }
    }

    function pauseAllPageVideos() {
        document.querySelectorAll('video').forEach(function (v) {
            try { v.pause(); } catch (e) {}
        });
        var teaserCard = document.getElementById('teaserCard');
        var indicator = document.getElementById('playPauseIndicator');
        if (teaserCard) teaserCard.classList.add('paused');
        if (indicator) indicator.innerHTML = '<i class="fas fa-play"></i>';
    }

    function openLightbox(images, index, title) {
        pauseAllPageVideos();
        var lb = document.getElementById('lightbox');
        var lightImg = document.getElementById('lightImg');
        if (!lb || !lightImg || !images || !images.length) return;

        lbState.images = images;
        lbState.index = (index + images.length) % images.length;
        lbState.title = title || 'Lunaro Films';
        lbState.lastFocus = document.activeElement;

        ensureLightboxMeta();
        renderLightboxFrame();
        lb.style.display = 'flex';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        var closeBtn = lb.querySelector('.lf-lb-close');
        if (closeBtn) closeBtn.focus();
    }

    function renderLightboxFrame() {
        var lightImg = document.getElementById('lightImg');
        var titleEl = document.getElementById('lfLbTitle');
        var counterEl = document.getElementById('lfLbCounter');
        var opt = (window.LUNARO_PHOTOS && window.LUNARO_PHOTOS.opt) ? window.LUNARO_PHOTOS.opt : function (u) { return u; };
        lightImg.style.opacity = '0.25';
        lightImg.src = opt(lbState.images[lbState.index], 1600);
        lightImg.onload = function () { lightImg.style.opacity = '1'; };
        if (titleEl) titleEl.textContent = lbState.title;
        if (counterEl) counterEl.textContent = (lbState.index + 1) + ' / ' + lbState.images.length;
    }

    function stepLightbox(delta) {
        if (!lbState.images.length) return;
        lbState.index = (lbState.index + delta + lbState.images.length) % lbState.images.length;
        renderLightboxFrame();
    }

    function closeLightbox() {
        var lb = document.getElementById('lightbox');
        if (lb) lb.style.display = 'none';
        if (lbState.lastFocus && lbState.lastFocus.focus) lbState.lastFocus.focus();
    }

    function initLightboxControls() {
        var lb = document.getElementById('lightbox');
        if (!lb) return;
        var prev = document.getElementById('prevBtn');
        var next = document.getElementById('nextBtn');
        var closeBtn = lb.querySelector('.lf-lb-close');

        if (prev) prev.onclick = function (e) { e.stopPropagation(); stepLightbox(-1); };
        if (next) next.onclick = function (e) { e.stopPropagation(); stepLightbox(1); };
        if (closeBtn) closeBtn.onclick = function (e) { e.stopPropagation(); closeLightbox(); };
        lb.onclick = function (e) { if (e.target === lb) closeLightbox(); };

        document.addEventListener('keydown', function (e) {
            if (lb.style.display !== 'flex') return;
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') stepLightbox(1);
            if (e.key === 'ArrowLeft') stepLightbox(-1);
        });

        var touchStartX = 0;
        lb.addEventListener('touchstart', function (e) { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
        lb.addEventListener('touchend', function (e) {
            var dx = e.changedTouches[0].clientX - touchStartX;
            if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
        }, { passive: true });
    }

    function mountAlbumGallery(config) {
        var container = document.getElementById(config.containerId || 'gallery');
        var tabsEl = config.tabsId ? document.getElementById(config.tabsId) : null;
        var bannerEl = config.bannerId ? document.getElementById(config.bannerId) : null;
        var loadMoreWrap = config.loadMoreId ? document.getElementById(config.loadMoreId) : null;
        if (!container || !config.albums || !config.albums.length) return;

        var opt = (window.LUNARO_PHOTOS && window.LUNARO_PHOTOS.opt) ? window.LUNARO_PHOTOS.opt : function (u) { return u; };
        var srcset = (window.LUNARO_PHOTOS && window.LUNARO_PHOTOS.srcset) ? window.LUNARO_PHOTOS.srcset : function () { return ''; };
        var pageSize = config.pageSize || 15;
        var activeAlbum = config.albums[0];
        var renderedCount = 0;

        function renderChunk() {
            var slice = activeAlbum.images.slice(renderedCount, renderedCount + pageSize);
            slice.forEach(function (url, offset) {
                var idx = renderedCount + offset;
                var item = document.createElement('button');
                item.type = 'button';
                item.className = 'photo-item';
                item.style.border = 'none';
                item.style.padding = '0';
                item.style.width = '100%';
                item.style.display = 'block';
                item.setAttribute('aria-label', 'View ' + activeAlbum.title + ' photo ' + (idx + 1));

                var img = document.createElement('img');
                img.src = opt(url, 768);
                var ss = srcset(url, [480, 768, 1200]);
                if (ss) {
                    img.srcset = ss;
                    img.sizes = '(max-width: 600px) 92vw, (max-width: 1024px) 46vw, 31vw';
                }
                img.alt = activeAlbum.title + ' — Photograph ' + (idx + 1);
                img.loading = idx < 3 ? 'eager' : 'lazy';
                img.decoding = 'async';
                img.draggable = false;

                item.appendChild(img);
                item.addEventListener('click', function () {
                    openLightbox(activeAlbum.images, idx, activeAlbum.title);
                });
                container.appendChild(item);
            });

            renderedCount += slice.length;
            updateLoadMore();
        }

        function updateLoadMore() {
            if (!loadMoreWrap) return;
            var remaining = activeAlbum.images.length - renderedCount;
            if (remaining > 0) {
                loadMoreWrap.innerHTML = '';
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lf-load-more-btn';
                btn.textContent = 'Load More Photographs (' + remaining + ' remaining)';
                btn.addEventListener('click', renderChunk);
                loadMoreWrap.appendChild(btn);
            } else {
                loadMoreWrap.innerHTML = '';
            }
        }

        function selectAlbum(album) {
            activeAlbum = album;
            renderedCount = 0;
            container.innerHTML = '';
            if (tabsEl) {
                tabsEl.querySelectorAll('.lf-album-tab').forEach(function (t) {
                    var on = t.dataset.albumId === album.id;
                    t.classList.toggle('is-active', on);
                    t.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
            }
            if (bannerEl) {
                var scriptMarkup = album.script ? '<span class="lf-script" style="font-size:1.65rem;margin-right:10px;">' + album.script + '</span>' : '';
                bannerEl.innerHTML =
                    '<div>' + scriptMarkup + '<h3>' + album.title + '</h3></div>' +
                    '<div class="lf-album-banner-meta">' + album.images.length + ' Photographs &bull; ' + (album.accent || 'Curated Gallery') + '</div>';
            }
            renderChunk();
            if (typeof config.onSelect === 'function') {
                config.onSelect(album);
            }
        }

        if (tabsEl && config.albums.length > 1) {
            tabsEl.innerHTML = '';
            config.albums.forEach(function (alb) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lf-album-tab';
                btn.dataset.albumId = alb.id;
                btn.innerHTML = alb.shortLabel + '<span class="lf-album-count">(' + alb.images.length + ')</span>';
                btn.addEventListener('click', function () { selectAlbum(alb); });
                tabsEl.appendChild(btn);
            });
        }

        var hash = (window.location.hash || '').replace('#', '').toLowerCase();
        var matched = config.albums.find(function (a) { return a.id.toLowerCase() === hash; });
        selectAlbum(matched || config.albums[0]);
    }

    window.LunaroGallery = {
        mount: mountAlbumGallery,
        openLightbox: openLightbox,
        stepLightbox: stepLightbox,
        closeLightbox: closeLightbox
    };


    /* ----------------------------------------------------------------------
       5B. TRUE 3D INTERACTIVE PERSPECTIVE CARDS (WEDDING COLLECTION)
       ---------------------------------------------------------------------- */
    function init3DAlbumCards() {
        if (REDUCED || TOUCH) return;
        var cards = document.querySelectorAll('.lf-album-card, [data-card-3d]');
        cards.forEach(function (card) {
            if (card.dataset.lf3dBound) return;
            card.dataset.lf3dBound = '1';
            var maxTilt = 7;

            card.addEventListener('pointermove', function (e) {
                var rect = card.getBoundingClientRect();
                var px = (e.clientX - rect.left) / rect.width;
                var py = (e.clientY - rect.top) / rect.height;
                var ry = (px - 0.5) * (maxTilt * 2);
                var rx = (0.5 - py) * (maxTilt * 1.8);
                card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
                card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
                card.style.setProperty('--ty', '-6px');
                card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
                card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
            }, { passive: true });

            card.addEventListener('pointerleave', function () {
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
                card.style.setProperty('--ty', '0px');
            });
        });
    }

    /* ----------------------------------------------------------------------
       0. CLEAN ADDRESS BAR URLS (HIDES index.html & .html ON HTTP/HTTPS)
       ---------------------------------------------------------------------- */
    function initCleanAddressBar() {
        try {
            if (!window.history || !window.history.replaceState) return;
            if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;
            var path = window.location.pathname;
            var clean = path;
            if (/\/index\.html$/i.test(clean)) {
                clean = clean.replace(/\/index\.html$/i, '/');
            } else if (/\.html$/i.test(clean)) {
                clean = clean.replace(/\.html$/i, '');
            }
            if (clean !== path) {
                window.history.replaceState(null, '', clean + window.location.search + window.location.hash);
            }
        } catch (e) {}
    }


    /* ----------------------------------------------------------------------
       5C. ZERO-DELAY FRAME-LOCKED AMBIENT BACKGROUND MIRROR (0ms SYNC)
           Paints the blurred hero background directly from #teaserVideo so
           there is only ONE video stream — impossible to drift or delay.
       ---------------------------------------------------------------------- */
    function initAmbientHeroMirror() {
        var video = document.getElementById('teaserVideo');
        var canvas = document.getElementById('heroBgCanvas');
        if (!video || !canvas) return;

        var ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        canvas.width = 160;
        canvas.height = 90;
        var rafId = null;

        function paintFrame() {
            if (video.readyState >= 2) {
                try {
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                } catch (e) {}
            }
        }

        function loop() {
            rafId = null;
            paintFrame();
            if (!video.paused && !video.ended) {
                rafId = requestAnimationFrame(loop);
            }
        }

        function startMirror() {
            paintFrame();
            if (!rafId && !video.paused && !video.ended) {
                rafId = requestAnimationFrame(loop);
            }
        }

        video.addEventListener('loadeddata', paintFrame);
        video.addEventListener('seeked', paintFrame);
        video.addEventListener('play', startMirror);
        video.addEventListener('playing', startMirror);
        video.addEventListener('pause', function () {
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
            paintFrame();
        });

        startMirror();
    }

    function boot() {
        initCleanAddressBar();
        initAnchorNav();
        initHero();
        initWebGLExhibition();
        initReveals();
        initSubpage3DCard();
        initAmbientHeroMirror();
        init3DAlbumCards();
        initLightboxControls();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
