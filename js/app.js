// ============================================================
// Funny Faces - Core Application (Router + State + Data)
// ============================================================

const App = (() => {
    'use strict';

    // ------------------------------------------------------------------
    // Configuration
    // ------------------------------------------------------------------
    const CONFIG = Object.freeze({
        SWIPE_THRESHOLD_PX: 120,
        STORAGE_PREFIX: 'funny_faces_',
        IMAGES_PATH: 'assets/image/',
        CSV_PATH: 'assets/data/data.csv',
        CSV_STORAGE_KEY: 'funny_faces_seeded',
    });

    const IMAGE_FILENAMES = Object.freeze([
        '16733247-portrait-of-young-man-making-a-funny-face-isolated-on-white.jpg',
        '2854639-png-studio-shot-of-an-elderly-man-making-a-funny-face-against-a-grey-background-fit_400_400.jpg',
        '2854640-png-studio-shot-of-an-elderly-man-making-a-funny-face-against-a-grey-background-zoom_90.jpg',
        '360_F_101240032_ERAFELIAbnMTT3nB2lzs9tGFIuJTnIAr.jpg',
        '360_F_101877977_Xh7ugsP9avguHVHqL929CQXQw0K5lN98.jpg',
        '360_F_140842203_dxeLjRwQsafgsdZwOs3gQ3mVV4nZAyLe.jpg',
        '51129721-portrait-of-a-man-making-funny-face-against-gray-background.jpg',
        '65426156-full-collection-of-real-funny-faces-people-making-silly-expressions.jpg',
        'asian-man-making-funny-face-scary-60958998.webp',
        'cute-girl-making-silly-funny-face-isolated-WKY39W.jpg',
        'depositphotos_129337390-stock-photo-man-making-funny-face.jpg',
        'funny-face-portrait-young-man-making-amusing-gestures-happy-hilarious-faces-having-fun-millennial-male-silly-isolated-146670824.webp',
        'gettyimages-1127302482-612x612.jpg',
        'istockphoto-174217396-170667a.jpg',
        'man-making-a-funny-face-A5PEXW.jpg',
        'man-making-a-funny-face-A5PM3X.jpg',
        'man-making-a-funny-face-BJRH4P.jpg',
        'man-making-funny-face-14720946.webp',
        'portrait-african-american-man-making-260nw-126181016.webp',
        'portrait-african-american-man-making-260nw-126181064.webp',
        'portrait-silly-asian-male-making-funny-faces-with-hands-face-showing-tongue_368093-11289.avif',
        'stock-photo-portrait-of-african-american-man-making-funny-face-126181058.jpg',
        'stock-photo-silly-cross-eyed-nerd-man-making-funny-face-isolated-on-white-background-141522439.jpg',
        'woman-funny-face-mocking-someone-making-fun-something-cruel-way-young-pretty-71794897.webp',
    ]);

    // ------------------------------------------------------------------
    // State
    // ------------------------------------------------------------------
    const state = {
        images: [],
        queue: [],        // shuffled queue of images for the current cycle
        queueIndex: 0,    // position in the queue
        isSwiping: false,
        isAnimating: false,
        currentPage: 'face',
        detailFilename: null,
    };

    // ------------------------------------------------------------------
    // DOM refs
    // ------------------------------------------------------------------
    const $content = $('#content');
    const $menuToggle = $('#menuToggle');
    const $drawer = $('#drawer');
    const $drawerOverlay = $('#drawerOverlay');

    // ------------------------------------------------------------------
    // Storage Helpers
    // ------------------------------------------------------------------

    const getStoredCount = (filename) => {
        const key = CONFIG.STORAGE_PREFIX + filename;
        const stored = localStorage.getItem(key);
        return stored !== null ? parseInt(stored, 10) : null; // null = not seeded yet
    };

    const setStoredCount = (filename, count) => {
        const key = CONFIG.STORAGE_PREFIX + filename;
        localStorage.setItem(key, count);
    };

    // ------------------------------------------------------------------
    // CSV Parsing
    // ------------------------------------------------------------------

    const parseCsvLine = (line) => {
        const result = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (inQuotes) {
                if (ch === '"') {
                    if (i + 1 < line.length && line[i + 1] === '"') {
                        current += '"';
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current += ch;
                }
            } else {
                if (ch === '"') {
                    inQuotes = true;
                } else if (ch === ',') {
                    result.push(current);
                    current = '';
                } else {
                    current += ch;
                }
            }
        }
        result.push(current);
        return result;
    };

    /** Seed localStorage from CSV if not already seeded */
    const seedFromCsv = async () => {
        if (localStorage.getItem(CONFIG.CSV_STORAGE_KEY) === 'true') return;

        try {
            const response = await fetch(CONFIG.CSV_PATH);
            const text = await response.text();
            const lines = text.trim().split('\n');

            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                const parsed = parseCsvLine(line);
                if (parsed.length < 2) continue;
                const filename = parsed[0];
                const count = parseInt(parsed[1], 10);
                if (filename && !isNaN(count)) {
                    setStoredCount(filename, count);
                }
            }

            localStorage.setItem(CONFIG.CSV_STORAGE_KEY, 'true');
        } catch (err) {
            // If CSV doesn't exist, seed with zeros
            console.warn('Could not fetch data.csv, seeding with zeros.');
            IMAGE_FILENAMES.forEach((filename) => {
                if (getStoredCount(filename) === null) {
                    setStoredCount(filename, 0);
                }
            });
            localStorage.setItem(CONFIG.CSV_STORAGE_KEY, 'true');
        }
    };

    // ------------------------------------------------------------------
    // Shuffle (Fisher-Yates)
    // ------------------------------------------------------------------

    const shuffleArray = (arr) => {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };

    /** Rebuild the queue with all images in random order */
    const rebuildQueue = () => {
        state.queue = shuffleArray(state.images);
        state.queueIndex = 0;
    };

    // ------------------------------------------------------------------
    // Data Loading
    // ------------------------------------------------------------------

    const loadImages = () => {
        state.images = IMAGE_FILENAMES.map((filename) => {
            const count = getStoredCount(filename);
            return {
                filename,
                src: CONFIG.IMAGES_PATH + filename,
                count: count !== null ? count : 0,
            };
        });
        // Build initial shuffled queue
        rebuildQueue();
    };

    // ------------------------------------------------------------------
    // Router
    // ------------------------------------------------------------------

    const navigate = (hash) => {
        // Close drawer
        closeDrawer();

        if (!hash || hash === '#face') {
            state.currentPage = 'face';
            state.detailFilename = null;
            FacePage.render();
        } else if (hash === '#leaderboard') {
            state.currentPage = 'leaderboard';
            state.detailFilename = null;
            LeaderboardPage.render();
        } else if (hash.startsWith('#detail/')) {
            const filename = hash.replace('#detail/', '');
            state.currentPage = 'detail';
            state.detailFilename = filename;
            DetailPage.render(filename);
        }

        // Update active link in drawer
        $('.drawer__link').removeClass('drawer__link--active');
        $(`.drawer__link[data-page="${state.currentPage}"]`).addClass('drawer__link--active');
    };

    // ------------------------------------------------------------------
    // Menu / Drawer
    // ------------------------------------------------------------------

    const openDrawer = () => {
        $drawer.addClass('drawer--open');
        $drawerOverlay.addClass('drawer-overlay--visible');
    };

    const closeDrawer = () => {
        $drawer.removeClass('drawer--open');
        $drawerOverlay.removeClass('drawer-overlay--visible');
    };

    const setupMenuEvents = () => {
        $menuToggle.on('click', openDrawer);
        $drawerOverlay.on('click', closeDrawer);

        // Drawer links use hash navigation, which triggers hashchange
        $(document).on('click', '.drawer__link', (e) => {
            closeDrawer();
        });
    };

    // ------------------------------------------------------------------
    // Hidden CSV Export (Ctrl+Shift+E)
    // ------------------------------------------------------------------

    const generateCsvContent = () => {
        const header = 'filename,count';
        const rows = state.images.map((img) => {
            const escaped = img.filename.includes(',') || img.filename.includes('"')
                ? `"${img.filename.replace(/"/g, '""')}"`
                : img.filename;
            return `${escaped},${img.count}`;
        });
        return [header, ...rows].join('\n');
    };

    const downloadCsv = () => {
        const csv = generateCsvContent();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'data.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const setupDevExport = () => {
        $(document).on('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'E') {
                e.preventDefault();
                downloadCsv();
            }
        });
    };

    // ------------------------------------------------------------------
    // Setup (called from bootstrap)
    // ------------------------------------------------------------------

    const init = () => {
        setupMenuEvents();
        setupDevExport();
    };

    // ------------------------------------------------------------------
    // Public API
    // ------------------------------------------------------------------

    return {
        state,
        CONFIG,
        IMAGE_FILENAMES,

        getStoredCount,
        setStoredCount,
        loadImages,
        seedFromCsv,
        shuffleArray,
        rebuildQueue,

        navigate,
        closeDrawer,
        downloadCsv,

        init,
    };
})();

// ------------------------------------------------------------------
// Bootstrap
// ------------------------------------------------------------------
$(document).ready(async () => {
    'use strict';

    // Seed from CSV on first load
    await App.seedFromCsv();
    App.loadImages();

    // Initialise app UI events
    App.init();

    // Handle hash routing
    const handleHash = () => App.navigate(window.location.hash);
    $(window).on('hashchange', handleHash);
    handleHash();
});