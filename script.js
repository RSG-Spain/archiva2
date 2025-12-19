document.addEventListener('DOMContentLoaded', () => {
    const swiperWrapper = document.getElementById('swiper-wrapper');
    const modal = document.getElementById('post-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalDate = document.getElementById('modal-date');
    const postImagesContainer = document.getElementById('post-images');
    const closeButton = document.querySelector('.close-button');
    const toggleButton = document.getElementById('content-toggle');
    const filterInput = document.getElementById('post-filter');

    let swiperInstance = null;
    let currentCategory = 'bioinforma2';
    let allPosts = {}; // Store fetched posts
    let isInitialLoad = true; // Flag for intro animation (to be worked on)

    // Fetch posts data
    fetch('posts.json')
        .then(response => response.json())
        .then(data => {
            allPosts = data;
            // Initial render after data is loaded
            loadCategory(currentCategory);
        })
        .catch(error => {
            console.error('Error loading posts:', error);
            swiperWrapper.innerHTML = '<div style="color: white; text-align: center; width: 100%; padding-top: 50px;">Error cargando posts. Por favor, intenta recargar la página.</div>';
        });

    // Filter event listener
    filterInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        loadCategory(currentCategory, searchTerm);
    });

    toggleButton.addEventListener('click', () => {
        const mainTitle = document.getElementById('main-title');
        const mainSubtitle = document.getElementById('main-subtitle');

        // Add fade out class
        mainTitle.classList.add('text-fade-out');
        mainSubtitle.classList.add('text-fade-out');
        toggleButton.classList.add('text-fade-out');

        // Wait for fade out
        setTimeout(() => {
            if (currentCategory === 'bioinforma2') {
                currentCategory = 'bioinfocomms';
                toggleButton.textContent = 'Cambiar a Bioinforma2';
                mainTitle.textContent = 'RSG-Spain | Archivo de BioinfoComms';
                mainSubtitle.textContent = 'Comunicando bioinformática, un BioinfoComms a la vez';
            } else {
                currentCategory = 'bioinforma2';
                toggleButton.textContent = 'Cambiar a BioinfoComms';
                mainTitle.textContent = 'RSG-Spain | Archivo de Bioinforma2';
                mainSubtitle.textContent = 'Aprendiendo bioinformática, un Bioinforma2 a la vez';
            }

            // Clear filter when switching categories
            filterInput.value = '';
            loadCategory(currentCategory);

            // Remove fade out class to fade in
            mainTitle.classList.remove('text-fade-out');
            mainSubtitle.classList.remove('text-fade-out');
            toggleButton.classList.remove('text-fade-out');
        }, 500); // Match transition duration in CSS
    });

    function loadCategory(category, searchTerm = '') {
        let posts = allPosts[category];

        if (searchTerm) {
            posts = posts.filter(post => post.title.toLowerCase().includes(searchTerm));
        }

        // Destroy existing swiper if it exists
        if (swiperInstance) {
            swiperInstance.destroy(true, true);
            swiperInstance = null;
        }

        // Clear wrapper
        swiperWrapper.innerHTML = '';

        // Sort posts descending by date (Newest first)
        posts.sort((a, b) => {
            if (a.date && b.date) {
                return new Date(b.date) - new Date(a.date);
            }
            return 0;
        });

        if (posts.length === 0) {
            swiperWrapper.innerHTML = '<div style="color: white; text-align: center; width: 100%; padding-top: 50px;">No se encontraron posts.</div>';
            return;
        }

        renderSlides(posts);
        initializeSwiper(posts);
    }

    function renderSlides(posts) {
        posts.forEach(post => {
            const slide = document.createElement('div');
            slide.className = 'swiper-slide';

            // Determine border color based on date
            let borderClass = 'border-old'; // Default for < 2025-01-01

            // Try to parse the date. Dates in JSON are YYYY-MM-DD
            if (post.date) {
                const postDate = new Date(post.date);
                const july2025 = new Date('2025-07-01');
                const jan2025 = new Date('2025-01-01');

                if (postDate >= july2025) {
                    borderClass = 'border-recent'; // Gold
                } else if (postDate >= jan2025) {
                    borderClass = 'border-mid'; // Orange
                }
            } else {
                borderClass = 'border-old'; // Default for < 2025-01-01
            }

            // Create slide content
            slide.innerHTML = `
                <div class="image-wrapper ${borderClass}">
                    <img src="${post.folder}/${post.cover}" alt="${post.title}">
                </div>
                <div class="slide-content">
                    <h3>${post.title}</h3>
                    <p class="slide-date">${post.date || ''}</p>
                </div>
            `;

            // Add click event to open modal
            slide.addEventListener('click', () => openModal(post));

            swiperWrapper.appendChild(slide);
        });
    }

    function initializeSwiper(posts) {
        swiperInstance = new Swiper('.swiper-container', {
            effect: 'coverflow',
            grabCursor: true,
            centeredSlides: true,
            slidesPerView: 'auto',
            coverflowEffect: {
                rotate: 50,
                stretch: 0,
                depth: 100,
                modifier: 1,
                slideShadows: true,
            },
            pagination: {
                el: '.swiper-pagination',
                clickable: true,
            },
            initialSlide: 0, // Start with the first (newest) post
            keyboard: {
                enabled: true,
            },
            mousewheel: {
                thresholdDelta: 70,
            },
        });
    }

    function openModal(post) {
        modalTitle.textContent = post.title;
        modalDate.textContent = post.date;
        postImagesContainer.innerHTML = '';

        post.images.forEach(image => {
            const img = document.createElement('img');
            img.src = post.folder + '/' + image;
            img.alt = post.title;
            img.loading = 'lazy';
            postImagesContainer.appendChild(img);
        });

        modal.classList.add('show');
        document.body.style.overflow = 'hidden'; // Disable background scrolling
    }

    function closeModal() {
        modal.classList.remove('show');
    }

    closeButton.addEventListener('click', closeModal);

    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });

    // Escape key to close modal
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal.classList.contains('show')) {
            closeModal();
        }
    });
});
