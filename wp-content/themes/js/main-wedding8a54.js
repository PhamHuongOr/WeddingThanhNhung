const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Each library is started on its own, so one that failed to load cannot take the others down

//AOS ANIMATION
if (window.AOS) {
    AOS.init({
        once: true,
        duration: 700,
        offset: 60,
        disable: () => reduceMotion,
    });
} else {
    // without AOS its CSS would keep these blocks invisible
    document.querySelectorAll('[data-aos]').forEach((el) => el.removeAttribute('data-aos'));
}

// Looping makes Swiper move slides around in the page, so keep the original photo order for the viewer
const albumLinks = [...document.querySelectorAll('.album-slide [data-fancybox]')];

// SWIPER: both albums autoplay from page load
window.Swiper && new Swiper(".album-slide", {
    effect: "coverflow",
    grabCursor: true,
    centeredSlides: true,
    slidesPerView: "auto",
    loop: true,
    loopAdditionalSlides: 2,
    coverflowEffect: {
        rotate: 50,
        stretch: 0,
        depth: 100,
        modifier: 1,
        slideShadows: true,
    },
    // Runs even with reduced motion on, at the couple's request; hovering pauses it
    autoplay: {
        delay: 3000,
        pauseOnMouseEnter: true,
    },
    a11y: {
        prevSlideMessage: 'Ảnh trước',
        nextSlideMessage: 'Ảnh tiếp theo',
        firstSlideMessage: 'Đây là ảnh đầu tiên',
        lastSlideMessage: 'Đây là ảnh cuối cùng',
        paginationBulletMessage: 'Đến ảnh {{index}}',
        containerRoleDescriptionMessage: 'Bộ sưu tập ảnh',
        itemRoleDescriptionMessage: 'Ảnh',
        slideLabelMessage: 'Ảnh {{index}} trên {{slidesLength}}',
    },
});

// FANCY BOX
const galleryVietnamese = {
    NEXT: 'Ảnh tiếp theo',
    PREV: 'Ảnh trước',
    GOTO: 'Đến ảnh số %d',
};
const imageVietnamese = {
    PANUP: 'Di chuyển lên',
    PANDOWN: 'Di chuyển xuống',
    PANLEFT: 'Di chuyển sang trái',
    PANRIGHT: 'Di chuyển sang phải',
    ZOOMIN: 'Phóng to',
    ZOOMOUT: 'Thu nhỏ',
    TOGGLEZOOM: 'Thay đổi mức thu phóng',
    TOGGLE1TO1: 'Xem kích thước gốc',
    ITERATEZOOM: 'Thay đổi mức thu phóng',
    ROTATECCW: 'Xoay ngược chiều kim đồng hồ',
    ROTATECW: 'Xoay theo chiều kim đồng hồ',
    FLIPX: 'Lật ngang',
    FLIPY: 'Lật dọc',
    FITX: 'Vừa chiều ngang',
    FITY: 'Vừa chiều dọc',
    RESET: 'Đặt lại',
    TOGGLEFS: 'Bật hoặc tắt toàn màn hình',
};
const fancyboxOptions = {
    l10n: {
        ...imageVietnamese,
        CLOSE: 'Đóng',
        NEXT: 'Ảnh tiếp theo',
        PREV: 'Ảnh trước',
        MODAL: 'Cửa sổ xem nội dung. Nhấn phím Esc để đóng.',
        ERROR: 'Đã có lỗi xảy ra. Vui lòng thử lại sau.',
        IMAGE_ERROR: 'Không tìm thấy hình ảnh',
        ELEMENT_NOT_FOUND: 'Không tìm thấy nội dung',
        AJAX_NOT_FOUND: 'Không tải được nội dung',
        AJAX_FORBIDDEN: 'Không có quyền tải nội dung',
        IFRAME_ERROR: 'Không tải được trang',
        TOGGLE_ZOOM: 'Thay đổi mức thu phóng',
        TOGGLE_THUMBS: 'Hiện hoặc ẩn ảnh thu nhỏ',
        TOGGLE_SLIDESHOW: 'Bật hoặc tắt trình chiếu',
        TOGGLE_FULLSCREEN: 'Bật hoặc tắt toàn màn hình',
        DOWNLOAD: 'Tải xuống',
    },
    Carousel: { l10n: galleryVietnamese },
    Images: { Panzoom: { l10n: imageVietnamese } },
    Thumbs: { Carousel: { l10n: galleryVietnamese } },
};
window.Fancybox?.bind('[data-fancybox]:not([data-fancybox="pre-wedding"])', fancyboxOptions);
window.Fancybox && document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('.album-slide [data-fancybox]');
    if (!link) return;

    event.preventDefault();
    Fancybox.fromNodes(albumLinks, { ...fancyboxOptions, startIndex: albumLinks.indexOf(link), triggerEl: link });
});

// Contact details are revealed in individual inline popups.
document.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-copy]');
    if (!button) return;

    const status = button.closest('.person-popup')?.querySelector('.copy-status');
    try {
        await navigator.clipboard.writeText(button.dataset.copy);
        if (status) status.textContent = button.dataset.copyKind === 'account'
            ? 'Đã sao chép số tài khoản.'
            : 'Đã sao chép số điện thoại.';
    } catch {
        if (status) status.textContent = 'Chưa sao chép được. Bạn có thể chọn nội dung để sao chép.';
    }
});

// SECTION NAVIGATION: the floating buttons scroll to the previous or next part of the page
const sectionNav = document.querySelector('.section-nav');
if (sectionNav) {
    const upButton = sectionNav.querySelector('[data-direction="up"]');
    const downButton = sectionNav.querySelector('[data-direction="down"]');
    // the invitations share a section with the countdown but are a stop of their own
    const stops = [...document.querySelectorAll('section[id], .invitation-vu-quy')];
    let target = null; // where a running scroll is heading, so quick repeated clicks keep advancing
    let settleTimer;

    const stopPositions = () => {
        const end = document.documentElement.scrollHeight - window.innerHeight;
        return stops.map((stop) => {
            const space = stop.matches('section') ? 0 : 32;
            return Math.round(Math.min(end, Math.max(0, stop.getBoundingClientRect().top + window.scrollY - space)));
        });
    };
    const findStop = (direction, from) => direction === 'up'
        ? stopPositions().findLast((top) => top < from - 4)
        : stopPositions().find((top) => top > from + 4);
    const updateButtons = () => {
        const from = target ?? window.scrollY;
        upButton.setAttribute('aria-disabled', findStop('up', from) === undefined);
        downButton.setAttribute('aria-disabled', findStop('down', from) === undefined);
    };
    const settle = () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
            target = null;
            updateButtons();
        }, 150);
    };

    sectionNav.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const top = findStop(button.dataset.direction, target ?? window.scrollY);
        if (top === undefined) return;
        target = top;
        window.scrollTo({ top });
        updateButtons();
        settle();
    });
    window.addEventListener('scroll', settle, { passive: true });
    window.addEventListener('resize', settle);
    sectionNav.hidden = false;
    updateButtons();
}

// AUDIO toggle lives in the inline script in index.html
