// ============================================================
// Funny Faces - Detail Page (Full Screen Image)
// ============================================================

const DetailPage = (() => {
    'use strict';

    const $content = $('#content');

    const render = (filename) => {
        const state = App.state;
        const img = state.images.find((im) => im.filename === filename);

        if (!img) {
            // Fallback: go back to leaderboard
            window.location.hash = '#leaderboard';
            return;
        }

        const html = `
            <div class="detail-page">
                <a href="#leaderboard" class="detail-page__back">←</a>
                <img class="detail-page__image" src="${img.src}" alt="${img.filename}">
                <div class="detail-page__caption">${img.filename}</div>
            </div>
        `;

        $content.html(html);
    };

    return { render };
})();