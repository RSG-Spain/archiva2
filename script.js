document.addEventListener('DOMContentLoaded', () => {
    const CATEGORY_META = {
        all: {
            label: 'Todos',
            title: 'RSG-Spain <span class="title-sep">|</span> Archiva2',
            subtitle: 'Todo el archivo de divulgación científica de RSG-Spain',
            accent1: '#ff5a5f',
            accent2: '#f59e0b',
        },
        bioinforma2: {
            label: 'Bioinforma2',
            title: 'RSG-Spain <span class="title-sep">|</span> Archivo de Bioinforma2',
            subtitle: 'Aprendiendo bioinformática, un Bioinforma2 a la vez',
            accent1: '#ff5e62',
            accent2: '#f59e0b',
        },
        bioinfocomms: {
            label: 'BioinfoComms',
            title: 'RSG-Spain <span class="title-sep">|</span> Archivo de BioinfoComms',
            subtitle: 'Comunicando ciencia e investigación bioinformática, un BioinfoComms a la vez',
            accent1: '#6366f1',
            accent2: '#a855f7',
        },
        bioinfopaths: {
            label: 'BioinfoPaths',
            title: 'RSG-Spain <span class="title-sep">|</span> Archivo de BioinfoPaths',
            subtitle: 'Recursos y orientación para tu camino en bioinformática',
            accent1: '#ec4899',
            accent2: '#f472b6',
        },
    };

    const CATEGORY_ORDER = ['all', 'bioinforma2', 'bioinfopaths', 'bioinfocomms'];

    const MONTHS_ES = [
        'ene', 'feb', 'mar', 'abr', 'may', 'jun',
        'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
    ];

    // DOM Elements
    const mainTitle = document.getElementById('main-title');
    const mainSubtitle = document.getElementById('main-subtitle');
    const headerStats = document.getElementById('header-stats');
    const brandReset = document.getElementById('brand-reset');
    const categoryTabs = document.querySelectorAll('.cat-tab');
    const tabIndicator = document.getElementById('cat-tab-indicator');
    const mainStage = document.querySelector('.main-stage');
    const filterInput = document.getElementById('post-filter');
    const clearSearchBtn = document.getElementById('clear-search');
    const searchKbd = document.getElementById('search-kbd');
    const controlsWrapper = document.querySelector('.controls-wrapper');
    const mobileFiltersToggle = document.getElementById('mobile-filters-toggle');
    const mobileFiltersFold = document.getElementById('mobile-filters-fold');
    const mobileFilterCount = document.getElementById('mobile-filter-count');
    const mobileFiltersDone = document.getElementById('mobile-filters-done');
    const tagsTrigger = document.getElementById('tags-trigger');
    const authorsTrigger = document.getElementById('authors-trigger');
    const tagsTriggerBadge = document.getElementById('tags-trigger-badge');
    const authorsTriggerBadge = document.getElementById('authors-trigger-badge');
    const filterDrawer = document.getElementById('filter-drawer');
    const drawerTitle = document.getElementById('drawer-title');
    const drawerCloseBtn = document.getElementById('drawer-close-btn');
    const facetCloud = document.getElementById('facet-cloud');
    const activeFiltersBar = document.getElementById('active-filters-bar');
    const yearPillsContainer = document.getElementById('year-pills');
    const sortToggleBtn = document.getElementById('sort-toggle');
    const sortLabel = document.getElementById('sort-label');
    const viewButtons = document.querySelectorAll('.view-btn');
    const resultsMeta = document.getElementById('results-meta');

    const carouselStage = document.getElementById('carousel-stage');
    const swiperWrapper = document.getElementById('swiper-wrapper');
    const gridStage = document.getElementById('grid-stage');
    const postsGrid = document.getElementById('posts-grid');
    const emptyState = document.getElementById('empty-state');
    const resetFiltersBtn = document.getElementById('reset-filters-btn');

    // Modal DOM Elements
    const modal = document.getElementById('post-modal');
    const modalBackdrop = document.getElementById('modal-backdrop');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const modalCatBadge = document.getElementById('modal-cat-badge');
    const modalDate = document.getElementById('modal-date');
    const modalSlideCounter = document.getElementById('modal-slide-counter');
    const modalTitle = document.getElementById('modal-title');
    const modalAuthors = document.getElementById('modal-authors');
    const modalTags = document.getElementById('modal-tags');
    const readerModeBtn = document.getElementById('reader-mode-btn');
    const readerModeLabel = document.getElementById('reader-mode-label');
    const sharePostBtn = document.getElementById('share-post-btn');

    const modalCarouselReader = document.getElementById('modal-carousel-reader');
    const activeSlideImg = document.getElementById('active-slide-img');
    const stageImageFrame = document.getElementById('stage-image-frame');
    const slidePrevBtn = document.getElementById('slide-prev-btn');
    const slideNextBtn = document.getElementById('slide-next-btn');
    const mobilePrevBtn = document.getElementById('mobile-prev-btn');
    const mobileNextBtn = document.getElementById('mobile-next-btn');
    const thumbnailStrip = document.getElementById('thumbnail-strip');

    const modalVerticalReader = document.getElementById('modal-vertical-reader');
    const postImagesContainer = document.getElementById('post-images');
    const toastEl = document.getElementById('toast');

    // App State
    let rawData = { bioinforma2: [], bioinfocomms: [], bioinfopaths: [] };
    let allPostsFlat = [];
    let currentCategory = 'bioinforma2';
    let currentYear = 'all';
    let currentTag = '';
    let currentAuthor = '';
    let openDrawerPanel = null; // null | 'tags' | 'authors'
    let mobileFiltersOpen = false;
    let currentSearch = '';
    let sortDesc = true;
    let viewMode = localStorage.getItem('archiva2_view') || 'carousel';
    let readerMode = localStorage.getItem('archiva2_reader') || 'carousel'; // 'carousel' | 'vertical'
    let swiperInstance = null;
    let bgEngine = null;

    // Active Modal State
    let activePost = null;
    let activeSlideIdx = 0;
    let toastTimer = null;
    let categoryTransitionId = 0;
    let categoryTimer = null;
    let cleanupTimer = null;

    const prefersReducedMotion = () =>
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isMobileViewport = () => window.matchMedia('(max-width: 640px)').matches;

    function updateTabIndicator(instant = false) {
        if (!tabIndicator) return;
        const activeTab = document.querySelector('.cat-tab.active');
        if (!activeTab) return;

        if (instant) {
            tabIndicator.classList.add('no-transition');
        }

        tabIndicator.style.width = `${activeTab.offsetWidth}px`;
        tabIndicator.style.height = `${activeTab.offsetHeight}px`;
        tabIndicator.style.transform = `translate3d(${activeTab.offsetLeft}px, ${activeTab.offsetTop}px, 0)`;
        tabIndicator.classList.add('ready');

        if (instant) {
            // Force reflow then re-enable spring transition
            void tabIndicator.offsetWidth;
            tabIndicator.classList.remove('no-transition');
        }
    }

    window.addEventListener('resize', () => updateTabIndicator(true));
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => updateTabIndicator(true));
    }

    // Helpers
    function normalizeText(str) {
        return (str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function encodePath(folder, filename) {
        return `${folder}/${filename}`
            .split('/')
            .map(seg => encodeURIComponent(seg))
            .join('/');
    }

    function encodeRelativePath(relPath) {
        return String(relPath || '')
            .split('/')
            .map(seg => encodeURIComponent(seg))
            .join('/');
    }

    function getCoverSrc(post) {
        if (post.thumb) return encodeRelativePath(post.thumb);
        return encodePath(post.folder, post.cover);
    }

    function formatDateEs(dateStr) {
        if (!dateStr) return 'Archivo clásico';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        const year = parts[0];
        const monthIdx = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return dateStr;
        return `${day} ${MONTHS_ES[monthIdx]} ${year}`;
    }

    function getCategoryMeta(catKey) {
        return CATEGORY_META[catKey] || CATEGORY_META.bioinforma2;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove('show');
        }, 2400);
    }

    // Fetch posts data
    fetch('posts.json')
        .then(res => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
        })
        .then(data => {
            rawData = {
                bioinforma2: data.bioinforma2 || [],
                bioinfocomms: data.bioinfocomms || [],
                bioinfopaths: data.bioinfopaths || [],
            };

            allPostsFlat = [
                ...rawData.bioinforma2,
                ...rawData.bioinfocomms,
                ...rawData.bioinfopaths,
            ];

            updateCategoryCounts();
            updateHeaderStats();
            syncViewButtons();
            syncReaderModeUI();
            renderYearPills();
            updateFacetTriggers();
            renderActiveFilterChips();
            renderPosts();
            requestAnimationFrame(() => updateTabIndicator(true));
            handleInitialDeepLink();
        })
        .catch(err => {
            console.error('Error loading posts.json:', err);
            headerStats.textContent = 'Error cargando datos';
            emptyState.classList.remove('hidden');
            carouselStage.classList.add('hidden');
            gridStage.classList.add('hidden');
            document.getElementById('empty-state-msg').textContent =
                'No se pudo cargar posts.json. Intenta recargar la página.';
        });

    function updateCategoryCounts() {
        document.getElementById('count-all').textContent = allPostsFlat.length;
        document.getElementById('count-bioinforma2').textContent = rawData.bioinforma2.length;
        document.getElementById('count-bioinfocomms').textContent = rawData.bioinfocomms.length;
        document.getElementById('count-bioinfopaths').textContent = rawData.bioinfopaths.length;
    }

    function updateHeaderStats() {
        const totalSlides = allPostsFlat.reduce((sum, p) => sum + (p.slideCount || p.images.length), 0);
        const years = allPostsFlat.map(p => p.year).filter(Boolean);
        const minY = years.length ? Math.min(...years) : 2022;
        const maxY = years.length ? Math.max(...years) : 2026;
        headerStats.textContent = `${allPostsFlat.length} posts · ${totalSlides} slides · ${minY}–${maxY}`;
    }

    function getBaseCategoryPosts(category = currentCategory) {
        if (category === 'all') return [...allPostsFlat];
        return [...(rawData[category] || [])];
    }

    function sortPosts(posts) {
        return posts.sort((a, b) => {
            const hasA = Boolean(a.date);
            const hasB = Boolean(b.date);

            if (hasA && hasB) {
                const cmp = a.date.localeCompare(b.date);
                if (cmp !== 0) return sortDesc ? -cmp : cmp;
            } else if (hasA !== hasB) {
                return hasA ? -1 : 1;
            }

            // Undated fallback: compare embedded number if present
            const numA = parseInt((a.title.match(/\d+/) || ['0'])[0], 10);
            const numB = parseInt((b.title.match(/\d+/) || ['0'])[0], 10);
            if (numA !== numB) return sortDesc ? numB - numA : numA - numB;

            return a.title.localeCompare(b.title, 'es');
        });
    }

    function getFilteredPosts() {
        let posts = getBaseCategoryPosts();

        if (currentYear !== 'all') {
            if (currentYear === 'classic') {
                posts = posts.filter(p => !p.year);
            } else {
                const y = parseInt(currentYear, 10);
                posts = posts.filter(p => p.year === y);
            }
        }

        if (currentTag) {
            posts = posts.filter(p => (p.tags || []).includes(currentTag));
        }

        if (currentAuthor) {
            posts = posts.filter(p => (p.authors || []).includes(currentAuthor));
        }

        if (currentSearch.trim()) {
            const q = normalizeText(currentSearch.trim());
            posts = posts.filter(p => {
                const haystack = normalizeText(
                    `${p.title} ${(p.authors || []).join(' ')} ${p.paperAuthor || ''} ${(p.tags || []).join(' ')} ${p.date || ''} ${p.category}`
                );
                return haystack.includes(q);
            });
        }

        return sortPosts(posts);
    }

    // === TAG & AUTHOR FACETS ===
    function computeFacetCounts(posts, field) {
        const counts = new Map();
        posts.forEach(p => {
            (p[field] || []).forEach(val => {
                counts.set(val, (counts.get(val) || 0) + 1);
            });
        });
        return Array.from(counts.entries()).sort((a, b) => {
            if (b[1] !== a[1]) return b[1] - a[1];
            return a[0].localeCompare(b[0], 'es');
        });
    }

    function updateFacetTriggers() {
        const basePosts = getBaseCategoryPosts();
        const tagCounts = computeFacetCounts(basePosts, 'tags');
        const authorCounts = computeFacetCounts(basePosts, 'authors');

        // Clear tag/author selection if unavailable in current category
        if (currentTag && !tagCounts.some(([t]) => t === currentTag)) {
            currentTag = '';
        }
        if (currentAuthor && !authorCounts.some(([a]) => a === currentAuthor)) {
            currentAuthor = '';
        }

        tagsTriggerBadge.textContent = tagCounts.length;
        authorsTriggerBadge.textContent = authorCounts.length;

        tagsTrigger.classList.toggle('has-active', Boolean(currentTag));
        authorsTrigger.classList.toggle('has-active', Boolean(currentAuthor));

        tagsTrigger.classList.toggle('open', openDrawerPanel === 'tags');
        authorsTrigger.classList.toggle('open', openDrawerPanel === 'authors');
        tagsTrigger.setAttribute('aria-expanded', String(openDrawerPanel === 'tags'));
        authorsTrigger.setAttribute('aria-expanded', String(openDrawerPanel === 'authors'));

        if (openDrawerPanel) {
            renderDrawerPanel(openDrawerPanel, tagCounts, authorCounts);
        }
    }

    function renderDrawerPanel(panel, tagCounts, authorCounts) {
        const isTags = panel === 'tags';
        const items = isTags ? tagCounts : authorCounts;
        const selected = isTags ? currentTag : currentAuthor;

        drawerTitle.textContent = isTags
            ? `Temas (${items.length})`
            : `Autores (${items.length})`;

        facetCloud.innerHTML = '';

        if (items.length === 0) {
            facetCloud.innerHTML = '<span style="color: var(--text-muted); font-size: 0.84rem;">No hay datos registrados en esta categoría.</span>';
            return;
        }

        items.forEach(([name, count]) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `facet-pill${selected === name ? ' active' : ''}`;
            btn.innerHTML = `<span>${escapeHtml(name)}</span><span class="facet-count">${count}</span>`;
            btn.addEventListener('click', () => {
                if (isTags) {
                    currentTag = currentTag === name ? '' : name;
                } else {
                    currentAuthor = currentAuthor === name ? '' : name;
                }
                if (isMobileViewport()) {
                    closeDrawer();
                    setMobileFiltersOpen(false);
                }
                updateFacetTriggers();
                renderActiveFilterChips();
                renderPosts();
            });
            facetCloud.appendChild(btn);
        });
    }

    function toggleDrawer(panel) {
        if (openDrawerPanel === panel) {
            closeDrawer();
            return;
        }
        openDrawerPanel = panel;
        controlsWrapper.classList.add('drawer-open');
        filterDrawer.classList.add('open');
        filterDrawer.setAttribute('aria-hidden', 'false');
        updateFacetTriggers();
    }

    function closeDrawer() {
        openDrawerPanel = null;
        controlsWrapper.classList.remove('drawer-open');
        filterDrawer.classList.remove('open');
        filterDrawer.setAttribute('aria-hidden', 'true');
        tagsTrigger.classList.remove('open');
        authorsTrigger.classList.remove('open');
        tagsTrigger.setAttribute('aria-expanded', 'false');
        authorsTrigger.setAttribute('aria-expanded', 'false');
    }

    tagsTrigger.addEventListener('click', () => toggleDrawer('tags'));
    authorsTrigger.addEventListener('click', () => toggleDrawer('authors'));
    drawerCloseBtn.addEventListener('click', closeDrawer);

    // Mobile folded filter panel toggle
    function setMobileFiltersOpen(open) {
        mobileFiltersOpen = Boolean(open);
        if (mobileFiltersFold) {
            mobileFiltersFold.classList.toggle('open', mobileFiltersOpen);
        }
        if (mobileFiltersToggle) {
            mobileFiltersToggle.classList.toggle('open', mobileFiltersOpen);
            mobileFiltersToggle.setAttribute('aria-expanded', String(mobileFiltersOpen));
        }
        if (!mobileFiltersOpen) {
            closeDrawer();
        }
    }

    function updateMobileFilterBadge(filteredCount) {
        let activeCount = 0;
        if (currentSearch.trim()) activeCount += 1;
        if (currentTag) activeCount += 1;
        if (currentAuthor) activeCount += 1;
        if (currentYear !== 'all') activeCount += 1;
        if (!sortDesc) activeCount += 1;

        if (mobileFilterCount) {
            mobileFilterCount.textContent = String(activeCount);
            mobileFilterCount.classList.toggle('hidden', activeCount === 0);
        }
        if (mobileFiltersToggle) {
            mobileFiltersToggle.classList.toggle('has-active', activeCount > 0);
        }
        if (mobileFiltersDone && typeof filteredCount === 'number') {
            mobileFiltersDone.textContent = filteredCount === 1
                ? 'Ver 1 post'
                : `Ver ${filteredCount} posts`;
        }
    }

    if (mobileFiltersToggle) {
        mobileFiltersToggle.addEventListener('click', () => {
            setMobileFiltersOpen(!mobileFiltersOpen);
        });
    }

    if (mobileFiltersDone) {
        mobileFiltersDone.addEventListener('click', () => {
            setMobileFiltersOpen(false);
        });
    }

    function renderActiveFilterChips() {
        const chips = [];
        if (currentTag) {
            chips.push({
                label: 'Tema',
                value: currentTag,
                onRemove: () => {
                    currentTag = '';
                    updateFacetTriggers();
                    renderActiveFilterChips();
                    renderPosts();
                },
            });
        }
        if (currentAuthor) {
            chips.push({
                label: 'Autor/a',
                value: currentAuthor,
                onRemove: () => {
                    currentAuthor = '';
                    updateFacetTriggers();
                    renderActiveFilterChips();
                    renderPosts();
                },
            });
        }
        if (isMobileViewport() && currentYear !== 'all') {
            chips.push({
                label: 'Año',
                value: currentYear === 'classic' ? 'Sin fecha' : currentYear,
                onRemove: () => {
                    currentYear = 'all';
                    renderYearPills(false);
                    renderActiveFilterChips();
                    renderPosts();
                },
            });
        }
        if (isMobileViewport() && currentSearch.trim()) {
            chips.push({
                label: 'Buscar',
                value: `“${currentSearch.trim()}”`,
                onRemove: () => {
                    filterInput.value = '';
                    currentSearch = '';
                    updateSearchUI();
                    renderActiveFilterChips();
                    renderPosts();
                },
            });
        }

        if (chips.length === 0) {
            activeFiltersBar.classList.add('hidden');
            activeFiltersBar.innerHTML = '';
            return;
        }

        activeFiltersBar.classList.remove('hidden');
        activeFiltersBar.innerHTML = '';
        chips.forEach(chip => {
            const el = document.createElement('span');
            el.className = 'active-chip';
            el.innerHTML = `<span class="active-chip-label">${chip.label}:</span><span>${escapeHtml(chip.value)}</span>`;
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.setAttribute('aria-label', `Quitar filtro ${chip.value}`);
            rm.innerHTML = '&times;';
            rm.addEventListener('click', chip.onRemove);
            el.appendChild(rm);
            activeFiltersBar.appendChild(el);
        });
    }

    function filterByTag(tag) {
        currentTag = currentTag === tag ? '' : tag;
        updateFacetTriggers();
        renderActiveFilterChips();
        renderPosts();
    }

    function filterByAuthor(author) {
        currentAuthor = currentAuthor === author ? '' : author;
        updateFacetTriggers();
        renderActiveFilterChips();
        renderPosts();
    }

    function renderYearPills(animate = false) {
        const posts = getBaseCategoryPosts();
        const yearSet = new Set(posts.map(p => p.year).filter(Boolean));
        const hasUndated = posts.some(p => !p.year);
        const sortedYears = Array.from(yearSet).sort((a, b) => b - a);

        if (currentYear !== 'all' && currentYear !== 'classic' && !yearSet.has(parseInt(currentYear, 10))) {
            currentYear = 'all';
        }
        if (currentYear === 'classic' && !hasUndated) {
            currentYear = 'all';
        }

        yearPillsContainer.innerHTML = '';
        let idx = 0;

        const addPill = (value, label) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `year-pill${currentYear === value ? ' active' : ''}${animate ? ' pill-enter' : ''}`;
            if (animate) {
                btn.style.setProperty('--pill-idx', String(idx));
            }
            idx += 1;
            btn.textContent = label;
            btn.addEventListener('click', () => {
                currentYear = value;
                renderYearPills(false);
                renderActiveFilterChips();
                renderPosts();
            });
            yearPillsContainer.appendChild(btn);
        };

        addPill('all', 'Todos');
        sortedYears.forEach(y => addPill(String(y), String(y)));
        if (hasUndated) addPill('classic', 'Sin fecha');
    }

    function buildCardHtml(post, isCarousel, index = 0) {
        const meta = getCategoryMeta(post.category);
        const coverSrc = getCoverSrc(post);
        const showCategoryBadge = currentCategory === 'all';
        const slideCount = post.slideCount || post.images.length;
        const dateLabel = formatDateEs(post.date);
        const eagerLimit = isCarousel ? 5 : 6;
        const isPriority = index < eagerLimit;
        const loadingAttr = isPriority ? 'eager' : 'lazy';
        const priorityAttr = index < 2 ? ' fetchpriority="high"' : '';
        const tagsHtml = (post.tags || [])
            .map(t => `<button type="button" class="card-tag-chip" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`)
            .join('');

        return `
            <div class="card-cover" style="--card-accent-1: ${meta.accent1}; --card-accent-2: ${meta.accent2};">
                <img src="${coverSrc}" alt="${escapeHtml(post.title)}" loading="${loadingAttr}" decoding="async"${priorityAttr}>
                <div class="card-badge-row">
                    <span class="slide-count-pill">${slideCount} slides</span>
                </div>
            </div>
            <div class="card-body">
                ${showCategoryBadge ? `<span class="inline-cat-pill cat-${post.category}">${meta.label}</span>` : ''}
                <h3 class="card-title" title="${escapeHtml(post.title)}">${escapeHtml(post.title)}</h3>
                ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
                <div class="card-meta">
                    <span class="card-date">${dateLabel}</span>
                    <span class="card-open-hint">Leer →</span>
                </div>
            </div>
        `;
    }

    function wireCardTagClicks(container) {
        container.querySelectorAll('.card-tag-chip').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                filterByTag(btn.dataset.tag);
            });
        });
    }

    function renderPosts(enterDir = 0) {
        const totalInCategory = getBaseCategoryPosts().length;
        const posts = getFilteredPosts();
        const isFiltered =
            currentYear !== 'all' ||
            Boolean(currentTag) ||
            Boolean(currentAuthor) ||
            currentSearch.trim().length > 0;

        // Destroy existing swiper cleanly
        if (swiperInstance) {
            swiperInstance.destroy(true, true);
            swiperInstance = null;
        }

        // Clear any leftover entrance animation classes
        carouselStage.classList.remove('enter-from-right', 'enter-from-left');

        updateMobileFilterBadge(posts.length);

        // Update results summary
        if (isFiltered) {
            resultsMeta.innerHTML = `
                <span>Mostrando <strong>${posts.length}</strong> de ${totalInCategory} posts</span>
                <button type="button" class="inline-reset-link" id="inline-reset-btn">Limpiar</button>
            `;
            document.getElementById('inline-reset-btn').addEventListener('click', resetFilters);
        } else {
            const meta = getCategoryMeta(currentCategory);
            const mobile = isMobileViewport();
            const hint = viewMode === 'carousel'
                ? (mobile ? 'Desliza y toca para leer' : 'Usa ← → o la rueda del ratón para navegar')
                : (mobile ? 'Toca cualquier portada' : 'Haz clic en cualquier portada para leer');
            resultsMeta.innerHTML = `
                <span><strong>${posts.length}</strong> ${mobile ? 'posts' : `publicaciones en ${meta.label}`}</span>
                <span>${hint}</span>
            `;
        }

        if (posts.length === 0) {
            carouselStage.classList.add('hidden');
            gridStage.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        if (viewMode === 'carousel') {
            gridStage.classList.add('hidden');
            carouselStage.classList.remove('hidden');
            renderCarousel(posts, enterDir);
        } else {
            carouselStage.classList.add('hidden');
            gridStage.classList.remove('hidden');
            renderGrid(posts, enterDir);
        }
    }

    function renderCarousel(posts, enterDir = 0) {
        swiperWrapper.innerHTML = '';
        const frag = document.createDocumentFragment();

        posts.forEach((post, index) => {
            const slide = document.createElement('div');
            slide.className = 'swiper-slide';
            slide.innerHTML = buildCardHtml(post, true, index);
            wireCardTagClicks(slide);

            slide.addEventListener('click', () => {
                if (swiperInstance && swiperInstance.activeIndex !== index) {
                    swiperInstance.slideTo(index);
                } else {
                    openModal(post);
                }
            });

            frag.appendChild(slide);
        });

        swiperWrapper.appendChild(frag);

        swiperInstance = new Swiper('#posts-swiper', {
            effect: 'coverflow',
            grabCursor: true,
            centeredSlides: true,
            slidesPerView: 'auto',
            speed: 420,
            coverflowEffect: {
                rotate: 26,
                stretch: -8,
                depth: 130,
                modifier: 1,
                slideShadows: true,
            },
            navigation: {
                nextEl: '.swiper-button-next',
                prevEl: '.swiper-button-prev',
            },
            pagination: {
                el: '.swiper-pagination',
                clickable: true,
                dynamicBullets: true,
                dynamicMainBullets: 5,
            },
            keyboard: {
                enabled: true,
            },
            mousewheel: {
                forceToAxis: true,
                thresholdDelta: 35,
            },
        });

        if (enterDir !== 0 && !prefersReducedMotion()) {
            void carouselStage.offsetWidth;
            carouselStage.classList.add(enterDir > 0 ? 'enter-from-right' : 'enter-from-left');
        }
    }

    function renderGrid(posts, enterDir = 0) {
        postsGrid.innerHTML = '';
        const shouldAnimate = enterDir !== 0 && !prefersReducedMotion();
        const frag = document.createDocumentFragment();

        posts.forEach((post, index) => {
            const card = document.createElement('article');
            card.className = 'grid-card';
            if (shouldAnimate && index < 12) {
                card.classList.add('card-enter');
                card.style.setProperty('--stagger', String(index));
                card.style.setProperty('--enter-x', `${enterDir > 0 ? 18 : -18}px`);
            }
            card.tabIndex = 0;
            card.setAttribute('role', 'button');
            card.setAttribute('aria-label', `Abrir publicación ${post.title}`);
            card.innerHTML = buildCardHtml(post, false, index);
            wireCardTagClicks(card);

            card.addEventListener('click', () => openModal(post));
            card.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openModal(post);
                }
            });

            frag.appendChild(card);
        });

        postsGrid.appendChild(frag);
    }

    // Choreographed Category Switching
    function setCategory(category, skipAnimation = false) {
        if (!CATEGORY_META[category]) return;

        const prevIdx = CATEGORY_ORDER.indexOf(currentCategory);
        const nextIdx = CATEGORY_ORDER.indexOf(category);
        const dir = nextIdx >= prevIdx ? 1 : -1;

        currentCategory = category;
        document.body.dataset.category = category;
        if (bgEngine) {
            bgEngine.setCategory(category, !skipAnimation);
        }

        categoryTabs.forEach(tab => {
            const active = tab.dataset.category === category;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', String(active));
        });

        // Immediately glide the liquid pill & shift ambient lighting
        updateTabIndicator(skipAnimation);

        // Cancel any in-flight transition cleanly
        clearTimeout(categoryTimer);
        clearTimeout(cleanupTimer);
        const token = ++categoryTransitionId;

        const meta = getCategoryMeta(category);

        if (skipAnimation || prefersReducedMotion()) {
            mainTitle.classList.remove('hero-exit-left', 'hero-exit-right', 'hero-enter-from-left', 'hero-enter-from-right');
            mainSubtitle.classList.remove('hero-exit-left', 'hero-exit-right', 'hero-enter-from-left', 'hero-enter-from-right');
            mainStage.classList.remove('stage-exit-left', 'stage-exit-right');
            mainStage.style.minHeight = '';
            mainTitle.style.setProperty('--title-accent-1', meta.accent1);
            mainTitle.style.setProperty('--title-accent-2', meta.accent2);
            mainTitle.innerHTML = meta.title;
            mainSubtitle.textContent = meta.subtitle;
            renderYearPills(false);
            updateFacetTriggers();
            renderActiveFilterChips();
            renderPosts(0);
            return;
        }

        // Preserve outgoing title colors until invisible (zero gradient snap)
        const prevMeta = getCategoryMeta(CATEGORY_ORDER[prevIdx] || 'bioinforma2');
        mainTitle.style.setProperty('--title-accent-1', prevMeta.accent1);
        mainTitle.style.setProperty('--title-accent-2', prevMeta.accent2);

        // Lock stage height briefly to prevent layout jump during swap
        const lockedHeight = mainStage.offsetHeight;
        if (lockedHeight > 0) {
            mainStage.style.minHeight = `${lockedHeight}px`;
        }

        // Phase 1: Directional silk exit
        const exitHeroClass = dir > 0 ? 'hero-exit-left' : 'hero-exit-right';
        const enterHeroClass = dir > 0 ? 'hero-enter-from-right' : 'hero-enter-from-left';
        const exitStageClass = dir > 0 ? 'stage-exit-left' : 'stage-exit-right';

        mainTitle.classList.remove('hero-exit-left', 'hero-exit-right', 'hero-enter-from-left', 'hero-enter-from-right');
        mainSubtitle.classList.remove('hero-exit-left', 'hero-exit-right', 'hero-enter-from-left', 'hero-enter-from-right');
        mainStage.classList.remove('stage-exit-left', 'stage-exit-right');

        mainTitle.classList.add(exitHeroClass);
        mainSubtitle.classList.add(exitHeroClass);
        mainStage.classList.add(exitStageClass);

        // Phase 2: Swap content & play staggered directional entrance
        categoryTimer = setTimeout(() => {
            if (token !== categoryTransitionId) return;

            mainTitle.style.setProperty('--title-accent-1', meta.accent1);
            mainTitle.style.setProperty('--title-accent-2', meta.accent2);
            mainTitle.innerHTML = meta.title;
            mainSubtitle.textContent = meta.subtitle;

            // Prep hero start position without transition, then animate smoothly into place
            mainTitle.classList.remove(exitHeroClass);
            mainSubtitle.classList.remove(exitHeroClass);
            mainTitle.classList.add(enterHeroClass);
            mainSubtitle.classList.add(enterHeroClass);

            renderYearPills(true);
            updateFacetTriggers();
            renderActiveFilterChips();
            renderPosts(dir);

            // Force reflow so browser registers start state before revealing
            void mainTitle.offsetWidth;
            mainStage.classList.remove(exitStageClass);

            requestAnimationFrame(() => {
                if (token !== categoryTransitionId) return;
                mainTitle.classList.remove(enterHeroClass);
                setTimeout(() => {
                    if (token !== categoryTransitionId) return;
                    mainSubtitle.classList.remove(enterHeroClass);
                }, 45);
            });

            cleanupTimer = setTimeout(() => {
                if (token !== categoryTransitionId) return;
                mainStage.style.minHeight = '';
                carouselStage.classList.remove('enter-from-right', 'enter-from-left');
            }, 600);
        }, 185);
    }

    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            if (tab.dataset.category !== currentCategory) {
                setCategory(tab.dataset.category);
            }
        });
    });

    // Search (debounced so typing fast doesn't rebuild Swiper on every keystroke)
    let searchDebounceTimer = null;
    function updateSearchUI() {
        const hasVal = filterInput.value.length > 0;
        clearSearchBtn.classList.toggle('hidden', !hasVal);
        searchKbd.classList.toggle('hidden', hasVal);
    }

    filterInput.addEventListener('input', e => {
        currentSearch = e.target.value;
        updateSearchUI();
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            renderActiveFilterChips();
            renderPosts();
        }, 120);
    });

    clearSearchBtn.addEventListener('click', () => {
        clearTimeout(searchDebounceTimer);
        filterInput.value = '';
        currentSearch = '';
        updateSearchUI();
        renderActiveFilterChips();
        filterInput.focus();
        renderPosts();
    });

    function resetFilters() {
        filterInput.value = '';
        currentSearch = '';
        currentYear = 'all';
        currentTag = '';
        currentAuthor = '';
        updateSearchUI();
        renderYearPills();
        updateFacetTriggers();
        renderActiveFilterChips();
        renderPosts();
    }

    resetFiltersBtn.addEventListener('click', resetFilters);

    brandReset.addEventListener('click', e => {
        e.preventDefault();
        resetFilters();
        setCategory('bioinforma2');
    });

    // Sort toggle
    sortToggleBtn.addEventListener('click', () => {
        sortDesc = !sortDesc;
        sortLabel.textContent = sortDesc ? 'Recientes' : 'Antiguos';
        renderPosts();
    });

    // View mode toggle
    function syncViewButtons() {
        viewButtons.forEach(btn => {
            const active = btn.dataset.view === viewMode;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    viewButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const nextView = btn.dataset.view;
            if (nextView === viewMode) return;
            viewMode = nextView;
            localStorage.setItem('archiva2_view', viewMode);
            syncViewButtons();
            renderPosts(viewMode === 'grid' ? 1 : -1);
        });
    });

    // === MODAL READER ===
    function openModal(post, updateHash = true) {
        activePost = post;
        activeSlideIdx = 0;

        const meta = getCategoryMeta(post.category);
        modalCatBadge.textContent = meta.label;
        modalDate.textContent = formatDateEs(post.date);
        modalTitle.textContent = post.title;

        // Populate modal authors (clickable) + paper author for BioinfoComms
        modalAuthors.innerHTML = '';
        const authorsList = post.authors || [];
        if (authorsList.length > 0 || post.paperAuthor) {
            if (post.paperAuthor) {
                const paperEl = document.createElement('span');
                paperEl.className = 'modal-paper-author';
                paperEl.textContent = `Artículo: ${post.paperAuthor}`;
                modalAuthors.appendChild(paperEl);
            }
            if (authorsList.length > 0) {
                const prefix = document.createElement('span');
                prefix.className = 'modal-meta-prefix';
                prefix.textContent = post.paperAuthor ? '· Post:' : 'Autoría:';
                modalAuthors.appendChild(prefix);

                authorsList.forEach(authorName => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'modal-author-chip';
                    btn.textContent = authorName;
                    btn.title = `Ver todos los posts de ${authorName}`;
                    btn.addEventListener('click', () => {
                        closeModal();
                        if (currentCategory !== 'all') {
                            setCategory('all', true);
                        }
                        currentAuthor = authorName;
                        updateFacetTriggers();
                        renderActiveFilterChips();
                        renderPosts(1);
                    });
                    modalAuthors.appendChild(btn);
                });
            }
            modalAuthors.classList.remove('hidden');
        } else {
            modalAuthors.classList.add('hidden');
        }

        // Populate modal tags (clickable)
        modalTags.innerHTML = '';
        const tagsList = post.tags || [];
        if (tagsList.length > 0) {
            tagsList.forEach(tagName => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'modal-tag-chip';
                btn.textContent = `#${tagName}`;
                btn.title = `Filtrar por tema: ${tagName}`;
                btn.addEventListener('click', () => {
                    closeModal();
                    if (currentCategory !== 'all') {
                        setCategory('all', true);
                    }
                    currentTag = tagName;
                    updateFacetTriggers();
                    renderActiveFilterChips();
                    renderPosts(1);
                });
                modalTags.appendChild(btn);
            });
            modalTags.classList.remove('hidden');
        } else {
            modalTags.classList.add('hidden');
        }

        // Build thumbnail strip
        thumbnailStrip.innerHTML = '';
        post.images.forEach((imgName, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `thumb-btn${idx === 0 ? ' active' : ''}`;
            btn.setAttribute('aria-label', `Ir a la diapositiva ${idx + 1}`);
            const img = document.createElement('img');
            img.src = encodePath(post.folder, imgName);
            img.alt = `Miniatura ${idx + 1}`;
            img.loading = 'lazy';
            btn.appendChild(img);
            btn.addEventListener('click', () => goToSlide(idx));
            thumbnailStrip.appendChild(btn);
        });

        // Build vertical reader slides
        postImagesContainer.innerHTML = '';
        post.images.forEach((imgName, idx) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'vertical-slide-item';

            const badge = document.createElement('span');
            badge.className = 'vertical-slide-num';
            badge.textContent = `${idx + 1} / ${post.images.length}`;

            const img = document.createElement('img');
            img.src = encodePath(post.folder, imgName);
            img.alt = `${post.title} — diapositiva ${idx + 1}`;
            img.loading = idx < 2 ? 'eager' : 'lazy';

            wrapper.appendChild(badge);
            wrapper.appendChild(img);
            postImagesContainer.appendChild(wrapper);
        });

        modalVerticalReader.scrollTop = 0;
        goToSlide(0);
        syncReaderModeUI();

        modal.hidden = false;
        requestAnimationFrame(() => modal.classList.add('show'));
        document.body.classList.add('modal-open');
        if (bgEngine) bgEngine.setPaused(true);

        if (swiperInstance && swiperInstance.keyboard) {
            swiperInstance.keyboard.disable();
        }

        if (updateHash && post.id) {
            history.replaceState(null, '', `#post=${encodeURIComponent(post.id)}`);
        }
    }

    function goToSlide(idx) {
        if (!activePost) return;
        const total = activePost.images.length;
        activeSlideIdx = Math.max(0, Math.min(idx, total - 1));

        const src = encodePath(activePost.folder, activePost.images[activeSlideIdx]);
        activeSlideImg.classList.remove('swiping');
        activeSlideImg.style.transform = '';
        activeSlideImg.style.opacity = '';
        activeSlideImg.src = src;
        activeSlideImg.alt = `${activePost.title} — diapositiva ${activeSlideIdx + 1} de ${total}`;

        modalSlideCounter.textContent = `${activeSlideIdx + 1} / ${total}`;
        const atFirst = activeSlideIdx === 0;
        const atLast = activeSlideIdx === total - 1;
        slidePrevBtn.disabled = atFirst;
        slideNextBtn.disabled = atLast;
        if (mobilePrevBtn) mobilePrevBtn.disabled = atFirst;
        if (mobileNextBtn) mobileNextBtn.disabled = atLast;

        const thumbs = thumbnailStrip.querySelectorAll('.thumb-btn');
        thumbs.forEach((btn, i) => {
            const isAct = i === activeSlideIdx;
            btn.classList.toggle('active', isAct);
            if (isAct) {
                btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        });

        // Preload adjacent slides for snappy flipping
        if (activeSlideIdx + 1 < total) {
            const nextImg = new Image();
            nextImg.src = encodePath(activePost.folder, activePost.images[activeSlideIdx + 1]);
        }
    }

    function syncReaderModeUI() {
        const isVertical = readerMode === 'vertical';
        modalCarouselReader.classList.toggle('hidden', isVertical);
        modalVerticalReader.classList.toggle('hidden', !isVertical);
        readerModeLabel.textContent = isVertical ? 'Vista diapositivas' : 'Vista vertical';
    }

    function closeModal() {
        if (!activePost) return;
        modal.classList.remove('show');
        document.body.classList.remove('modal-open');
        if (bgEngine) bgEngine.setPaused(false);
        activePost = null;

        setTimeout(() => {
            if (!activePost) modal.hidden = true;
        }, 240);

        if (swiperInstance && swiperInstance.keyboard) {
            swiperInstance.keyboard.enable();
        }

        if (window.location.hash.startsWith('#post=')) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }
    }

    readerModeBtn.addEventListener('click', () => {
        readerMode = readerMode === 'carousel' ? 'vertical' : 'carousel';
        localStorage.setItem('archiva2_reader', readerMode);
        syncReaderModeUI();
    });

    sharePostBtn.addEventListener('click', () => {
        if (!activePost) return;
        const shareUrl = `${window.location.origin}${window.location.pathname}#post=${encodeURIComponent(activePost.id)}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl)
                .then(() => showToast('¡Enlace copiado al portapapeles!'))
                .catch(() => showToast('Copia el enlace desde la barra de direcciones'));
        } else {
            showToast('Enlace actualizado en la barra de direcciones');
        }
    });

    slidePrevBtn.addEventListener('click', () => goToSlide(activeSlideIdx - 1));
    slideNextBtn.addEventListener('click', () => goToSlide(activeSlideIdx + 1));
    if (mobilePrevBtn) mobilePrevBtn.addEventListener('click', () => goToSlide(activeSlideIdx - 1));
    if (mobileNextBtn) mobileNextBtn.addEventListener('click', () => goToSlide(activeSlideIdx + 1));
    closeModalBtn.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);

    // Interactive touch swipe (live drag follow) + left/right edge tap inside modal slide stage
    let touchStartX = null;
    let touchStartY = null;
    let isHorizontalSwipe = false;

    stageImageFrame.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        isHorizontalSwipe = false;
    }, { passive: true });

    stageImageFrame.addEventListener('touchmove', e => {
        if (touchStartX === null || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;

        if (!isHorizontalSwipe && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
            isHorizontalSwipe = true;
            activeSlideImg.classList.add('swiping');
        }

        if (isHorizontalSwipe) {
            const total = activePost ? activePost.images.length : 1;
            const atEdge = (dx > 0 && activeSlideIdx === 0) || (dx < 0 && activeSlideIdx === total - 1);
            const dampedX = atEdge ? dx * 0.25 : dx * 0.72;
            activeSlideImg.style.transform = `translate3d(${dampedX}px, 0, 0)`;
            activeSlideImg.style.opacity = String(Math.max(0.55, 1 - Math.abs(dampedX) / 420));
        }
    }, { passive: true });

    stageImageFrame.addEventListener('touchend', e => {
        if (touchStartX === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        touchStartX = null;
        touchStartY = null;

        activeSlideImg.classList.remove('swiping');
        activeSlideImg.style.transform = '';
        activeSlideImg.style.opacity = '';

        if (isHorizontalSwipe && Math.abs(dx) > 42) {
            if (dx < 0) goToSlide(activeSlideIdx + 1);
            else goToSlide(activeSlideIdx - 1);
            isHorizontalSwipe = false;
            return;
        }
        isHorizontalSwipe = false;

        // Tap left/right 24% edge zone on mobile for effortless one-thumb paging
        if (isMobileViewport() && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
            const rect = stageImageFrame.getBoundingClientRect();
            const relX = (e.changedTouches[0].clientX - rect.left) / rect.width;
            if (relX > 0.76) goToSlide(activeSlideIdx + 1);
            else if (relX < 0.24) goToSlide(activeSlideIdx - 1);
        }
    }, { passive: true });

    stageImageFrame.addEventListener('touchcancel', () => {
        touchStartX = null;
        touchStartY = null;
        isHorizontalSwipe = false;
        activeSlideImg.classList.remove('swiping');
        activeSlideImg.style.transform = '';
        activeSlideImg.style.opacity = '';
    }, { passive: true });

    // Global keyboard shortcuts
    document.addEventListener('keydown', e => {
        if (activePost) {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeModal();
            } else if (readerMode === 'carousel' && e.key === 'ArrowRight') {
                e.preventDefault();
                goToSlide(activeSlideIdx + 1);
            } else if (readerMode === 'carousel' && e.key === 'ArrowLeft') {
                e.preventDefault();
                goToSlide(activeSlideIdx - 1);
            }
            return;
        }

        // "/" focuses search when not already typing
        if (e.key === '/' && document.activeElement !== filterInput) {
            e.preventDefault();
            filterInput.focus();
            filterInput.select();
        } else if (e.key === 'Escape' && document.activeElement === filterInput) {
            filterInput.blur();
        }
    });

    // Deep link support (#post=<id> or ?post=<id>)
    function handleInitialDeepLink() {
        let postId = '';
        if (window.location.hash.startsWith('#post=')) {
            postId = decodeURIComponent(window.location.hash.slice(6));
        } else {
            const params = new URLSearchParams(window.location.search);
            postId = params.get('post') || '';
        }
        if (!postId) return;

        const match = allPostsFlat.find(p => p.id === postId);
        if (match) {
            setCategory(match.category, true);
            openModal(match, false);
        }
    }

    window.addEventListener('hashchange', () => {
        if (window.location.hash.startsWith('#post=')) {
            handleInitialDeepLink();
        } else if (activePost) {
            closeModal();
        }
    });

    // === LIVING BIOLUMINESCENT BACKGROUND ENGINE (Hardware-Adaptive, Zero-Alloc Sprites) ===
    bgEngine = initLivingBackground(currentCategory);

    function initLivingBackground(initialCategory) {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas || !canvas.getContext) return null;
        const ctx = canvas.getContext('2d', { alpha: true });

        // Auto-detect constrained hardware (low core count or RAM)
        const lowHardware =
            (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) ||
            (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4);

        let perfLite = lowHardware;
        if (perfLite) {
            document.body.classList.add('perf-lite');
        }

        const PALETTES = {
            all: [
                [255, 90, 95],
                [245, 158, 11],
                [139, 92, 246],
            ],
            bioinforma2: [
                [255, 94, 98],
                [245, 158, 11],
                [251, 113, 133],
            ],
            bioinfocomms: [
                [99, 102, 241],
                [168, 85, 247],
                [34, 211, 238],
            ],
            bioinfopaths: [
                [236, 72, 153],
                [244, 114, 182],
                [139, 92, 246],
            ],
        };

        const clonePalette = p => p.map(c => [...c]);
        let currentPal = clonePalette(PALETTES[initialCategory] || PALETTES.bioinforma2);
        let targetPal = clonePalette(currentPal);
        let spritePalSnapshot = null;

        // Pre-rendered 64x64 glowing orb sprites (eliminates ~50 radialGradient allocations/frame)
        const SPRITE_SIZE = 64;
        const HALF_SPRITE = SPRITE_SIZE / 2;
        const nodeSprites = [0, 1, 2].map(() => {
            const c = document.createElement('canvas');
            c.width = SPRITE_SIZE;
            c.height = SPRITE_SIZE;
            return c;
        });

        let width = 0;
        let height = 0;
        let nodes = [];
        let ripples = [];
        let rafId = null;
        let isPaused = false;
        let scrollPauseTimer = null;
        let isScrolling = false;
        let time = 0;
        let lastRenderTime = performance.now();
        let slowFrameStreak = 0;

        // Reusable point buffers for the DNA helix (zero array allocations per frame)
        let strandAX = new Float32Array(0);
        let strandAY = new Float32Array(0);
        let strandBX = new Float32Array(0);
        let strandBY = new Float32Array(0);
        let helixSteps = 0;

        // Smooth pointer state (desktop only)
        const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false, strength: 0 };

        function rgba(rgb, alpha) {
            return `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${alpha})`;
        }

        function rebuildSprites(force = false) {
            if (!force && spritePalSnapshot) {
                let maxDiff = 0;
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 3; j++) {
                        const d = Math.abs(currentPal[i][j] - spritePalSnapshot[i][j]);
                        if (d > maxDiff) maxDiff = d;
                    }
                }
                if (maxDiff < 3) return;
            }
            spritePalSnapshot = clonePalette(currentPal);
            for (let i = 0; i < 3; i++) {
                const sctx = nodeSprites[i].getContext('2d');
                sctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
                const col = currentPal[i];
                const g = sctx.createRadialGradient(
                    HALF_SPRITE, HALF_SPRITE, 0,
                    HALF_SPRITE, HALF_SPRITE, HALF_SPRITE
                );
                g.addColorStop(0, 'rgba(255,255,255,0.68)');
                g.addColorStop(0.16, rgba(col, 0.7));
                g.addColorStop(0.45, rgba(col, 0.22));
                g.addColorStop(1, 'rgba(0,0,0,0)');
                sctx.fillStyle = g;
                sctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
            }
        }

        function buildNodes() {
            const mobile = width <= 640;
            const maxNodes = mobile ? 16 : (perfLite ? 24 : 38);
            const minNodes = mobile ? 14 : (perfLite ? 18 : 26);
            const count = Math.min(maxNodes, Math.max(minNodes, Math.floor((width * height) / 36000)));
            nodes = Array.from({ length: count }, (_, i) => ({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * (mobile ? 0.16 : 0.22),
                vy: (Math.random() - 0.5) * (mobile ? 0.14 : 0.19),
                radius: 1.4 + Math.random() * (mobile ? 1.6 : 2.1),
                phase: Math.random() * Math.PI * 2,
                speed: 0.55 + Math.random() * 1.0,
                colorIdx: i % 3,
                depth: 0.48 + Math.random() * 0.52,
            }));
        }

        function resize() {
            // DPR=1 cuts pixel fill rate by 75% on Retina displays while soft ambient visuals stay identical
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.max(1, Math.floor(width));
            canvas.height = Math.max(1, Math.floor(height));

            const mobile = width <= 640;
            helixSteps = mobile ? 26 : (perfLite ? 34 : 46);
            strandAX = new Float32Array(helixSteps + 1);
            strandAY = new Float32Array(helixSteps + 1);
            strandBX = new Float32Array(helixSteps + 1);
            strandBY = new Float32Array(helixSteps + 1);

            buildNodes();
            rebuildSprites(true);
            if (prefersReducedMotion()) {
                drawFrame(0);
            }
        }

        function lerpPalettes(dtFactor) {
            const rate = Math.min(1, 0.055 * dtFactor);
            let changed = false;
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    const diff = targetPal[i][j] - currentPal[i][j];
                    if (Math.abs(diff) > 0.15) {
                        currentPal[i][j] += diff * rate;
                        changed = true;
                    }
                }
            }
            if (changed) rebuildSprites(false);
        }

        // Flowing dual-strand DNA-inspired harmonic aurora ribbon (2 gradients/frame total)
        function drawHelixRibbon(t) {
            const mobile = width <= 640;
            const steps = helixSteps;
            const amp = mobile ? Math.min(34, height * 0.042) : Math.min(54, height * 0.068);
            const baseStartY = height * 0.72;
            const baseEndY = height * 0.26;
            const freq = mobile ? 0.0095 : 0.0058;
            const scrollShift = (window.scrollY || 0) * 0.08;
            const spanW = width + 80;

            for (let i = 0; i <= steps; i++) {
                const u = i / steps;
                const x = -40 + spanW * u;
                const spineY = baseStartY + (baseEndY - baseStartY) * u - scrollShift;
                const drift = Math.sin(u * 4.2 + t * 0.35) * (amp * 0.35);
                const phase = x * freq - t * 0.55;
                const s = Math.sin(phase) * amp;
                strandAX[i] = x;
                strandAY[i] = spineY + drift + s;
                strandBX[i] = x;
                strandBY[i] = spineY + drift - s;
            }

            // Batched whisper-thin base-pair cross-rungs (0 gradient allocations!)
            const rungStride = mobile ? 3 : 2;
            ctx.beginPath();
            for (let i = 2; i < steps - 1; i += rungStride) {
                ctx.moveTo(strandAX[i], strandAY[i]);
                ctx.lineTo(strandBX[i], strandBY[i]);
            }
            ctx.strokeStyle = rgba(currentPal[2], 0.068);
            ctx.lineWidth = 1;
            ctx.stroke();

            // Batched bioluminescent anchor dots along strand peaks
            ctx.fillStyle = rgba(currentPal[0], 0.24);
            ctx.beginPath();
            for (let i = 2; i < steps - 1; i += rungStride) {
                if (Math.abs(strandAY[i] - strandBY[i]) > amp * 1.1) {
                    ctx.moveTo(strandAX[i] + 1.8, strandAY[i]);
                    ctx.arc(strandAX[i], strandAY[i], 1.8, 0, Math.PI * 2);
                }
            }
            ctx.fill();

            ctx.fillStyle = rgba(currentPal[1], 0.24);
            ctx.beginPath();
            for (let i = 2; i < steps - 1; i += rungStride) {
                if (Math.abs(strandAY[i] - strandBY[i]) > amp * 1.1) {
                    ctx.moveTo(strandBX[i] + 1.8, strandBY[i]);
                    ctx.arc(strandBX[i], strandBY[i], 1.8, 0, Math.PI * 2);
                }
            }
            ctx.fill();

            const drawStrand = (xs, ys, rgb1, rgb2) => {
                const grad = ctx.createLinearGradient(0, baseStartY, width, baseEndY);
                grad.addColorStop(0, rgba(rgb1, 0));
                grad.addColorStop(0.18, rgba(rgb1, 0.22));
                grad.addColorStop(0.55, rgba(rgb2, 0.26));
                grad.addColorStop(0.86, rgba(rgb1, 0.18));
                grad.addColorStop(1, rgba(rgb2, 0));

                ctx.beginPath();
                ctx.moveTo(xs[0], ys[0]);
                for (let i = 1; i < steps; i++) {
                    const xc = (xs[i] + xs[i + 1]) * 0.5;
                    const yc = (ys[i] + ys[i + 1]) * 0.5;
                    ctx.quadraticCurveTo(xs[i], ys[i], xc, yc);
                }
                ctx.lineTo(xs[steps], ys[steps]);

                ctx.strokeStyle = grad;
                ctx.lineWidth = mobile ? 9 : 13;
                ctx.globalAlpha = 0.24;
                ctx.stroke();

                ctx.lineWidth = 1.4;
                ctx.globalAlpha = 0.85;
                ctx.stroke();
                ctx.globalAlpha = 1;
            };

            drawStrand(strandAX, strandAY, currentPal[0], currentPal[2]);
            drawStrand(strandBX, strandBY, currentPal[1], currentPal[0]);
        }

        // Bioluminescent network constellation (zero radial gradients per frame — uses cached sprites!)
        function drawConstellation(t, dtFactor) {
            const mobile = width <= 640;
            const linkDist = mobile ? 115 : 150;
            const linkDistSq = linkDist * linkDist;
            const pointerDistSq = 175 * 175;
            const usePointer = !mobile && !perfLite;

            if (usePointer) {
                if (pointer.active) {
                    pointer.x += (pointer.tx - pointer.x) * 0.12;
                    pointer.y += (pointer.ty - pointer.y) * 0.12;
                    pointer.strength = Math.min(1, pointer.strength + 0.08 * dtFactor);
                } else {
                    pointer.strength = Math.max(0, pointer.strength - 0.05 * dtFactor);
                }

                if (pointer.strength > 0.02) {
                    const auraSize = 360;
                    ctx.globalAlpha = 0.14 * pointer.strength;
                    ctx.drawImage(
                        nodeSprites[1],
                        pointer.x - auraSize * 0.5,
                        pointer.y - auraSize * 0.5,
                        auraSize,
                        auraSize
                    );
                    ctx.globalAlpha = 1;
                }
            }

            // Update positions
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                if (dtFactor > 0) {
                    n.x += (n.vx + Math.sin(t * 0.4 + n.phase) * 0.08) * dtFactor;
                    n.y += (n.vy + Math.cos(t * 0.35 + n.phase) * 0.07) * dtFactor;

                    if (usePointer && pointer.strength > 0.05) {
                        const dx = n.x - pointer.x;
                        const dy = n.y - pointer.y;
                        const d2 = dx * dx + dy * dy;
                        if (d2 > 1 && d2 < 24000) {
                            const invD = 1 / Math.sqrt(d2);
                            const push = (1 - d2 / 24000) * 0.2 * pointer.strength * dtFactor;
                            n.x += dx * invD * push;
                            n.y += dy * invD * push;
                        }
                    }

                    if (n.x < -30) n.x = width + 30;
                    else if (n.x > width + 30) n.x = -30;
                    if (n.y < -30) n.y = height + 30;
                    else if (n.y > height + 30) n.y = -30;
                }
            }

            // Gossamer links (no Math.sqrt inside O(N^2) loop!)
            ctx.lineWidth = 0.85;
            for (let i = 0; i < nodes.length; i++) {
                const a = nodes[i];
                for (let j = i + 1; j < nodes.length; j++) {
                    const b = nodes[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < linkDistSq) {
                        const falloff = 1 - d2 / linkDistSq;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.strokeStyle = rgba(currentPal[a.colorIdx], falloff * 0.16);
                        ctx.stroke();
                    }
                }

                if (usePointer && pointer.strength > 0.05) {
                    const dx = a.x - pointer.x;
                    const dy = a.y - pointer.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < pointerDistSq) {
                        const falloff = 1 - d2 / pointerDistSq;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(pointer.x, pointer.y);
                        ctx.strokeStyle = rgba(currentPal[1], falloff * 0.2 * pointer.strength);
                        ctx.stroke();
                    }
                }
            }

            // Stamp pre-rendered bioluminescent node sprites (fast GPU blit, 0 allocations)
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                const pulse = 0.55 + 0.45 * Math.sin(t * n.speed + n.phase);
                const size = n.radius * (7.2 + pulse * 2.6);
                ctx.globalAlpha = n.depth * pulse * 0.92;
                ctx.drawImage(
                    nodeSprites[n.colorIdx],
                    n.x - size * 0.5,
                    n.y - size * 0.5,
                    size,
                    size
                );
            }
            ctx.globalAlpha = 1;
        }

        function drawRipples(dtFactor) {
            const maxR = Math.hypot(width, height) * 0.95;
            for (let i = ripples.length - 1; i >= 0; i--) {
                const r = ripples[i];
                r.progress += 0.018 * dtFactor;
                if (r.progress >= 1) {
                    ripples.splice(i, 1);
                    continue;
                }
                const ease = 1 - Math.pow(1 - r.progress, 3);
                const radius = ease * maxR;
                const alpha = (1 - r.progress) * 0.22;

                ctx.beginPath();
                ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
                ctx.strokeStyle = rgba(r.color, alpha);
                ctx.lineWidth = 2 + (1 - r.progress) * 16;
                ctx.stroke();
            }
        }

        function drawFrame(dtFactor) {
            ctx.clearRect(0, 0, width, height);
            lerpPalettes(dtFactor || 1);
            drawHelixRibbon(time);
            drawConstellation(time, dtFactor);
            if (ripples.length > 0) drawRipples(dtFactor || 1);
        }

        function loop(now) {
            if (isPaused || document.hidden || prefersReducedMotion()) {
                rafId = null;
                return;
            }
            rafId = requestAnimationFrame(loop);

            // Pause background repaint while actively scrolling so scroll stays locked at 60fps
            if (isScrolling) return;

            // Smooth ambient frame pacing: ~36fps normal, ~24fps on low-power/mobile
            const minFrameMs = (perfLite || width <= 640) ? 40 : 27;
            const elapsed = now - lastRenderTime;
            if (elapsed < minFrameMs) return;

            const t0 = performance.now();
            const dt = Math.min(64, elapsed);
            lastRenderTime = now;
            const dtFactor = dt / 16.6667;
            time += dt * 0.001;

            drawFrame(dtFactor);

            // Dynamic watchdog: if rendering itself ever takes >12ms repeatedly, step into perf-lite
            if (!perfLite) {
                const workMs = performance.now() - t0;
                if (workMs > 12) {
                    slowFrameStreak += 1;
                    if (slowFrameStreak >= 8) {
                        perfLite = true;
                        document.body.classList.add('perf-lite');
                        resize();
                    }
                } else {
                    slowFrameStreak = 0;
                }
            }
        }

        function start() {
            if (rafId !== null || isPaused || document.hidden || prefersReducedMotion()) return;
            lastRenderTime = performance.now();
            rafId = requestAnimationFrame(loop);
        }

        function stop() {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        window.addEventListener('pointermove', e => {
            if (e.pointerType !== 'mouse' || perfLite) return;
            if (!pointer.active) {
                pointer.x = e.clientX;
                pointer.y = e.clientY;
            }
            pointer.tx = e.clientX;
            pointer.ty = e.clientY;
            pointer.active = true;
        }, { passive: true });

        window.addEventListener('pointerleave', () => {
            pointer.active = false;
        }, { passive: true });

        window.addEventListener('scroll', () => {
            isScrolling = true;
            clearTimeout(scrollPauseTimer);
            scrollPauseTimer = setTimeout(() => {
                isScrolling = false;
                lastRenderTime = performance.now();
            }, 130);
        }, { passive: true });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stop();
            else start();
        });

        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(resize, 150);
        });

        resize();
        start();

        return {
            setCategory(category, emitRipple = true) {
                const next = PALETTES[category] || PALETTES.bioinforma2;
                targetPal = clonePalette(next);
                if (emitRipple && !prefersReducedMotion()) {
                    const tabsEl = document.getElementById('category-tabs');
                    const rect = tabsEl ? tabsEl.getBoundingClientRect() : null;
                    ripples.push({
                        x: rect ? rect.left + rect.width / 2 : width / 2,
                        y: rect ? rect.top + rect.height / 2 : height * 0.2,
                        progress: 0,
                        color: [...next[0]],
                    });
                }
                if (prefersReducedMotion()) {
                    currentPal = clonePalette(next);
                    rebuildSprites(true);
                    drawFrame(0);
                }
            },
            setPaused(paused) {
                isPaused = paused;
                if (paused) stop();
                else start();
            },
        };
    }
});
