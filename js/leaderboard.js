// ============================================================
// Funny Faces - Leaderboard Page
// ============================================================

const LeaderboardPage = (() => {
    'use strict';

    const $content = $('#content');

    const render = () => {
        const state = App.state;
        const images = state.images;

        // Sort by count descending (funniest first, most boring last)
        const sorted = [...images].sort((a, b) => b.count - a.count);

        const html = `
            <div class="leaderboard-page">
                <h1 class="leaderboard-page__header">Leaderboard</h1>
                <div class="leaderboard-page__list">
                    ${sorted.map((img, index) => {
                        const isLast = index === sorted.length - 1;
                        return `
                            <a href="#detail/${img.filename}" class="leaderboard-page__item ${isLast ? 'leaderboard-page__item--boring' : ''}">
                                <span class="leaderboard-page__rank">#${index + 1}</span>
                                <img class="leaderboard-page__thumb" src="${img.src}" alt="" loading="lazy">
                                <div class="leaderboard-page__info">
                                    <span class="leaderboard-page__name">${img.filename}</span>
                                    <span class="leaderboard-page__score ${img.count >= 0 ? 'leaderboard-page__score--positive' : 'leaderboard-page__score--negative'}">
                                        ${img.count >= 0 ? '+' : ''}${img.count}
                                    </span>
                                </div>
                            </a>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        $content.html(html);
    };

    return { render };
})();