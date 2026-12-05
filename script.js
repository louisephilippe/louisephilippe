document.addEventListener('DOMContentLoaded', () => {
    const parseScheduleTime = (value, fallback) => {
        if (value == null) return fallback;
        if (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return NaN;
        return Date.parse(value);
    };

    const plainText = value => typeof value === 'string' ? value.trim() : '';

    const resolveWebLink = value => {
        const url = plainText(value);
        if (!url) return null;

        try {
            const link = new URL(url, document.baseURI);
            return ['http:', 'https:'].includes(link.protocol) ? link.href : null;
        } catch {
            return null;
        }
    };

    const shouldShow = (config, now) => {
        if (config?.enabled !== true) return false;

        const showFrom = parseScheduleTime(config.showFrom, -Infinity);
        const showUntil = parseScheduleTime(config.showUntil, Infinity);
        return showFrom <= now && now < showUntil;
    };

    const renderLinkButton = (button, config) => {
        const label = plainText(config?.label);
        const url = resolveWebLink(config?.url);
        if (!label || !url) return false;

        button.textContent = label;
        button.href = url;
        button.hidden = false;
        return true;
    };

    const renderBanner = (id, config, now) => {
        const banner = document.getElementById(id);
        if (!banner || !shouldShow(config, now)) return null;

        const title = plainText(config.title);
        const message = plainText(config.message);
        const hasButton = renderLinkButton(banner.querySelector('.highlight-button'), config.button);
        if (!title && !message && !hasButton) return null;

        banner.querySelector('strong').textContent = title;
        banner.querySelector('span').textContent = message;
        banner.querySelector('p').hidden = !title && !message;

        banner.hidden = false;
        return banner;
    };

    const renderAnnouncement = (config, now) => {
        const box = document.getElementById('announcement-box');
        if (!box || !shouldShow(config, now)) return;

        const title = box.querySelector('.announcement-content h2');
        const message = box.querySelector('.announcement-content p');
        const button = box.querySelector('.announcement-button');
        title.textContent = plainText(config.title);
        message.textContent = plainText(config.message);
        title.hidden = !title.textContent;
        message.hidden = !message.textContent;
        const hasButton = renderLinkButton(button, config.button);
        if (!title.textContent && !message.textContent && !hasButton) return;

        const expandedTitle = plainText(config.expanded?.title);
        const paragraphs = Array.isArray(config.expanded?.paragraphs)
            ? config.expanded.paragraphs.map(plainText).filter(Boolean)
            : [];
        if (expandedTitle || paragraphs.length) {
            const heading = box.querySelector('.announcement-expanded-content h2');
            heading.textContent = expandedTitle;
            heading.hidden = !expandedTitle;
            const text = box.querySelector('.expanded-text');
            text.hidden = !paragraphs.length;
            for (const paragraph of paragraphs) {
                const element = document.createElement('p');
                element.className = 'qr-description';
                element.textContent = paragraph;
                text.append(element);
            }
            box.classList.add('can-expand');
            setupAnnouncementExpansion(box);
        }
        box.hidden = false;
    };

    const loadSiteControls = async () => {
        try {
            const response = await fetch('./site-controls.json', { cache: 'no-store' });
            if (!response.ok) return;

            const config = await response.json();
            const now = Date.now();
            renderAnnouncement(config?.announcement, now);
            renderBanner('profile-banner', config?.profile, now);
            const maintenanceBanner = renderBanner('maintenance-banner', config?.maintenance, now);

            if (maintenanceBanner) {
                const reserveBannerSpace = () => {
                    const height = maintenanceBanner.getBoundingClientRect().height;
                    document.body.style.setProperty('--maintenance-banner-height', `${height}px`);
                };
                reserveBannerSpace();
                document.body.classList.add('maintenance-active');
                new ResizeObserver(reserveBannerSpace).observe(maintenanceBanner);
            }
        } catch (error) {
            console.warn('Could not load the site controls.', error);
        }
    };

    const loadPosts = async () => {
        const feed = document.getElementById('post-feed');
        const toggle = document.getElementById('post-feed-toggle');
        if (!feed || !toggle) return;

        try {
            const response = await fetch('./posts/feed.json', { cache: 'no-store' });
            if (!response.ok) return;

            const posts = await response.json();
            if (!Array.isArray(posts)) return;

            const profile = document.querySelector('.profile-card');
            const avatar = profile.querySelector('.profile-image').src;
            const name = profile.querySelector('.profile-name').textContent;
            const handle = profile.querySelector('.profile-handle').textContent;
            const fillIdentity = element => {
                element.querySelector('.feed-avatar').src = avatar;
                element.querySelector('.feed-name').textContent = name;
                element.querySelector('.feed-handle').textContent = handle;
            };

            const template = document.getElementById('post-template');
            const list = document.createDocumentFragment();
            const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'UTC' });
            const entries = posts.filter(post => {
                if (!plainText(post?.text) || !/^\d{4}-\d{2}-\d{2}$/.test(post.date)) return false;
                const date = new Date(post.date);
                return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === post.date;
            }).sort((first, second) => second.date.localeCompare(first.date));

            for (const post of entries) {
                const card = template.content.cloneNode(true);
                fillIdentity(card);

                const time = card.querySelector('time');
                time.dateTime = post.date;
                time.textContent = dateFormat.format(new Date(post.date));

                const title = card.querySelector('.post-title');
                title.textContent = plainText(post.title);
                title.hidden = !title.textContent;
                card.querySelector('.post-body').textContent = plainText(post.text);

                const url = resolveWebLink(post.link?.url);
                const label = plainText(post.link?.label);
                if (url && label) {
                    const link = card.querySelector('.post-link');
                    link.href = url;
                    link.textContent = label;
                    link.hidden = false;
                }

                list.append(card);
            }

            if (!list.childElementCount) return;
            fillIdentity(feed.querySelector('.feed-profile'));
            feed.querySelector('.post-list').append(list);

            toggle.addEventListener('click', () => {
                const opening = feed.hidden;
                feed.hidden = !opening;
                toggle.setAttribute('aria-expanded', String(opening));
                toggle.setAttribute('aria-label', opening ? 'Hide posts' : 'Show posts');

                if (opening) {
                    document.getElementById('posts-heading').focus({ preventScroll: true });
                    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    feed.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
                }
            });
            document.body.classList.add('has-posts');
            toggle.hidden = false;
        } catch (error) {
            console.warn('Could not load the posts.', error);
        }
    };

    loadPosts();

    // Set current year in footer
    const yearSpan = document.getElementById('year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    // Modal Logic (Instapay and License)
    const setupModal = (modalId, linkId, closeClass) => {
        const modal = document.getElementById(modalId);
        const link = document.getElementById(linkId);
        const closeBtn = modal ? modal.querySelector(closeClass) : null;

        if (modal && link && closeBtn) {
            // Open modal
            link.addEventListener('click', (e) => {
                e.preventDefault();
                modal.classList.remove('hidden');
                document.body.style.overflow = 'hidden';
            });

            // Close modal with button
            closeBtn.addEventListener('click', () => {
                modal.classList.add('hidden');
                document.body.style.overflow = '';
            });

            // Close modal when clicking outside
            window.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                    document.body.style.overflow = '';
                }
            });

            // Close modal with Escape key
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
                    modal.classList.add('hidden');
                    document.body.style.overflow = '';
                }
            });
        }
    };

    setupModal('instapay-modal', 'instapay-link', '.close-modal');
    setupModal('about-modal', 'about-link', '.close-modal');
    setupModal('website-modal', 'website-link', '.close-modal');

    const setupAnnouncementExpansion = announcementBox => {
        const closeExpandedBtn = document.getElementById('close-announcement-expanded');
        const expandedContent = announcementBox.querySelector('.announcement-expanded-content');
        let placeholder = null;
        let transitionTimer;

        const setBounds = rect => {
            announcementBox.style.top = `${rect.top}px`;
            announcementBox.style.left = `${rect.left}px`;
            announcementBox.style.width = `${rect.width}px`;
            announcementBox.style.height = `${rect.height}px`;
        };

        announcementBox.addEventListener('click', event => {
            if (placeholder || event.target.closest('a')) return;

            const rect = announcementBox.getBoundingClientRect();
            // Keep the card's grid slot while it moves to fixed positioning.
            placeholder = document.createElement('div');
            placeholder.className = 'card announcement-card';
            placeholder.style.visibility = 'hidden';
            placeholder.style.height = `${rect.height}px`;
            announcementBox.before(placeholder);

            setBounds(rect);
            announcementBox.style.position = 'fixed';
            announcementBox.style.zIndex = '9999';
            announcementBox.style.margin = '0';
            void announcementBox.offsetWidth;

            announcementBox.classList.add('expanded');
            expandedContent.classList.remove('hidden');
            document.body.style.overflow = 'hidden';

            transitionTimer = setTimeout(() => {
                announcementBox.style.top = '';
                announcementBox.style.left = '';
                announcementBox.style.width = '';
                announcementBox.style.height = '';
            }, 500);
        });

        closeExpandedBtn.addEventListener('click', event => {
            event.stopPropagation();
            if (!announcementBox.classList.contains('expanded')) return;

            clearTimeout(transitionTimer);
            setBounds(announcementBox.getBoundingClientRect());
            announcementBox.classList.remove('expanded');
            expandedContent.classList.add('hidden');
            document.body.style.overflow = '';
            void announcementBox.offsetWidth;
            setBounds(placeholder.getBoundingClientRect());

            setTimeout(() => {
                announcementBox.removeAttribute('style');
                placeholder.remove();
                placeholder = null;
            }, 500);
        });
    };

    loadSiteControls();

    // Email Obfuscation Logic
    const emailCards = document.querySelectorAll('.email.card');
    emailCards.forEach(card => {
        // Construct the href dynamically on interaction to avoid static scraping
        const setupEmailLink = function() {
            const user = this.getAttribute('data-contact');
            const domain = this.getAttribute('data-domain');
            if (user && domain && this.getAttribute('href') === '#') {
                this.setAttribute('href', `mailto:${user}@${domain}`);
            }
        };
        
        card.addEventListener('mouseover', setupEmailLink);
        card.addEventListener('touchstart', setupEmailLink);
        card.addEventListener('click', setupEmailLink);
    });
});
