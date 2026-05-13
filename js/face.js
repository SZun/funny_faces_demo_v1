// ============================================================
// Funny Faces - Face Page (Swipe Card)
// ============================================================

const FacePage = (() => {
    'use strict';

    const $content = $('#content');

    // ------------------------------------------------------------------
    // Rendering
    // ------------------------------------------------------------------

    const render = () => {
        const html = `
            <div class="face-page">
                <div class="swipe-card">
                    <div class="swipe-card__overlay"></div>
                    <span class="swipe-card__label swipe-card__label--left">
                        <span class="swipe-label-content">
                            <span class="material-symbols-rounded swipe-icon">not_interested</span>
                            <span class="swipe-label-text">Boring</span>
                        </span>
                    </span>
                    <span class="swipe-card__label swipe-card__label--right">
                        <span class="swipe-label-content">
                            <span class="material-symbols-rounded swipe-icon">favorite</span>
                            <span class="swipe-label-text">Funny</span>
                        </span>
                    </span>
                    <img class="swipe-card__image" src="" alt="Funny face">
                    <div class="swipe-card__thumbs">
                        <span class="swipe-card__thumb swipe-card__thumb--left">
                            <span class="material-symbols-rounded thumb-icon">not_interested</span>
                        </span>
                        <span class="swipe-card__thumb swipe-card__thumb--right">
                            <span class="material-symbols-rounded thumb-icon">favorite</span>
                        </span>
                    </div>
                </div>
            </div>
        `;

        $content.html(html);

        // Cache DOM refs for this page
        const $card = $('.swipe-card');
        const $image = $('.swipe-card__image');
        const state = App.state;

        // ------------------------------------------------------------------
        // Display helpers
        // ------------------------------------------------------------------

        const updateDisplay = () => {
            // If queue is empty, rebuild with a fresh random shuffle
            if (state.queue.length === 0) {
                App.rebuildQueue();
            }

            const currentImage = state.queue[state.queueIndex];
            if (!currentImage) return;

            $image.attr({
                src: currentImage.src,
                alt: `Image ${state.queueIndex + 1} of ${state.queue.length}`,
            });

            $card
                .removeClass(
                    'swipe-card--swiped-right swipe-card--swiped-left ' +
                    'swipe-card--swiping swipe-card--swiping-right swipe-card--swiping-left'
                )
                .css('transform', '')
                .css('opacity', '');

            state.isAnimating = false;
        };

        /** Get the current card width for percentage-based calculations */
        const getCardWidth = () => $card.outerWidth() || 300;

        // ------------------------------------------------------------------
        // Voting
        // ------------------------------------------------------------------

        const castVote = (isFunny) => {
            if (state.isAnimating) return;

            const currentImage = state.queue[state.queueIndex];
            if (!currentImage) return;

            state.isAnimating = true;

            if (isFunny) {
                currentImage.count++;
                App.setStoredCount(currentImage.filename, currentImage.count);
                $card.addClass('swipe-card--swiped-right');
            } else {
                currentImage.count--;
                App.setStoredCount(currentImage.filename, currentImage.count);
                $card.addClass('swipe-card--swiped-left');
            }

            // Remove this image from the queue after voting
            state.queue.splice(state.queueIndex, 1);

            // If queueIndex is now past the end, wrap to 0
            if (state.queueIndex >= state.queue.length) {
                state.queueIndex = 0;
            }

            setTimeout(() => {
                updateDisplay();
            }, 300);
        };

        // ------------------------------------------------------------------
        // Swipe handling
        // ------------------------------------------------------------------

        const handleSwipeMove = (clientX, startX) => {
            const deltaX = clientX - startX;
            const cardWidth = getCardWidth();
            const pct = Math.abs(deltaX) / cardWidth;

            // Card follows finger (always)
            const rotation = deltaX / 20;
            $card.css('transform', `translateX(${deltaX}px) rotate(${rotation}deg)`);
            const opacity = 1 - Math.min(pct * 1.5, 0.5);
            $card.css('opacity', opacity);

            // Show direction label + overlay immediately on any swipe (no threshold)
            if (deltaX > 0) {
                $card.addClass('swipe-card--swiping-right').removeClass('swipe-card--swiping-left');
            } else if (deltaX < 0) {
                $card.addClass('swipe-card--swiping-left').removeClass('swipe-card--swiping-right');
            } else {
                $card.removeClass('swipe-card--swiping-right swipe-card--swiping-left');
            }
        };

        const snapBack = () => {
            $card.removeClass(
                'swipe-card--swiping-right swipe-card--swiping-left swipe-card--swiping'
            );
            $card.css('transition', 'transform 0.3s ease, opacity 0.3s ease');
            $card.css('transform', '');
            $card.css('opacity', '');
            setTimeout(() => {
                $card.css('transition', '');
            }, 300);
        };

        // ------------------------------------------------------------------
        // Swipe events
        // ------------------------------------------------------------------

        const setupSwipeEvents = () => {
            let startX = 0;
            let currentX = 0;
            let isSwiping = false;

            const onSwipeStart = (clientX) => {
                if (state.isAnimating) return;
                startX = clientX;
                currentX = clientX;
                isSwiping = true;
                state.isSwiping = true;
                $card.addClass('swipe-card--swiping');
            };

            const onSwipeMove = (clientX) => {
                if (!isSwiping) return;
                currentX = clientX;
                handleSwipeMove(clientX, startX);
            };

            const onSwipeEnd = () => {
                if (!isSwiping || state.isAnimating) return;
                isSwiping = false;
                state.isSwiping = false;
                $card.removeClass('swipe-card--swiping');

                const deltaX = currentX - startX;
                const cardWidth = getCardWidth();

                // Calculate how much of the card is off-screen as a fraction of card width
                const $cardEl = $card[0];
                const cardRect = $cardEl.getBoundingClientRect();
                const screenWidth = window.innerWidth;

                let offScreenPct = 0;
                if (deltaX > 0) {
                    // Card moved right — how much is past the right edge?
                    offScreenPct = Math.max(0, (cardRect.right - screenWidth) / cardWidth);
                } else {
                    // Card moved left — how much is past the left edge?
                    offScreenPct = Math.max(0, (-cardRect.left) / cardWidth);
                }

                // Only commit if at least 40% of the card is off-screen
                if (offScreenPct >= 0.40) {
                    castVote(deltaX > 0);
                } else {
                    snapBack();
                }
            };

            // Touch
            $card.on('touchstart', (e) => {
                const touch = e.originalEvent.touches[0];
                onSwipeStart(touch.clientX);
            });

            $(document).on('touchmove', (e) => {
                if (!state.isSwiping) return;
                e.preventDefault();
                const touch = e.originalEvent.touches[0];
                onSwipeMove(touch.clientX);
            });

            $(document).on('touchend touchcancel', () => {
                onSwipeEnd();
            });

            // Mouse
            $card.on('mousedown', (e) => {
                e.preventDefault();
                onSwipeStart(e.clientX);
            });

            $(document).on('mousemove', (e) => {
                if (!state.isSwiping) return;
                e.preventDefault();
                onSwipeMove(e.clientX);
            });

            $(document).on('mouseup', () => {
                onSwipeEnd();
            });

            // Don't trigger on mouseleave — that was causing false votes
        };

        // ------------------------------------------------------------------
        // Keyboard events
        // ------------------------------------------------------------------

        const setupKeyboardEvents = () => {
            $(document).off('keydown.face').on('keydown.face', (e) => {
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
                if (state.isAnimating) return;

                if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    castVote(true);
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    castVote(false);
                }
            });
        };

        // ------------------------------------------------------------------
        // Init this page
        // ------------------------------------------------------------------

        updateDisplay();
        setupSwipeEvents();
        setupKeyboardEvents();

        // Cleanup keyboard handler when navigating away
        $content.one('remove', () => {
            $(document).off('keydown.face');
        });
    };

    return { render };
})();