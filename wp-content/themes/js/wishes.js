(() => {
    const form = document.getElementById('wishes-form');
    if (!form) return;

    const storageKey = 'thanh-nhung-wishes-v1';
    // Preview content is displayed separately and never saved as guest submissions.
    const sampleWishes = [
        {
            name: 'Mai Anh',
            message: 'Chúc Thanh và Nhung trăm năm hạnh phúc! Mong hai bạn luôn nắm tay nhau qua những ngày bình yên lẫn những lúc sóng gió. 💕',
        },
        {
            name: 'Minh Tuấn',
            message: 'Mừng ngày hai bạn về chung một nhà! Chúc tổ ấm nhỏ luôn đầy ắp tiếng cười, yêu thương và những bữa cơm thật ngon.',
        },
        {
            name: 'Ngọc Linh',
            message: 'Chúc cô dâu Nhung luôn rạng rỡ, chú rể Thanh luôn hạnh phúc. Từ hôm nay, mỗi hành trình đều có một người cùng sẻ chia nhé!',
        },
        {
            name: 'Hoàng Nam',
            message: 'Chúc mừng Thanh và Nhung! Chúc hai bạn có một đám cưới thật đáng nhớ và một cuộc hôn nhân ngọt ngào hơn cả ngày cưới. 🥂',
        },
        {
            name: 'Thu Hà',
            message: 'Mong hai bạn luôn dành cho nhau sự dịu dàng, kiên nhẫn và thấu hiểu. Chúc tình yêu hôm nay sẽ tiếp tục lớn lên trong từng ngày bên nhau.',
        },
        {
            name: 'Đức Anh',
            message: 'Chúc đôi bạn trẻ mãi yêu thương và đồng hành cùng nhau. Mong mọi dự định chung đều sớm thành hiện thực, mọi ngày đều có điều để mỉm cười!',
        },
        {
            name: 'Lan Hương',
            message: 'Gửi thật nhiều yêu thương đến Thanh và Nhung. Chúc ngôi nhà của hai bạn luôn là nơi bình yên nhất để trở về sau mỗi ngày. 🌷',
        },
        {
            name: 'Gia Bảo',
            message: 'Chúc mừng ngày chung đôi! Mong hai bạn có thật nhiều chuyến đi, thật nhiều kỷ niệm đẹp và luôn thấy may mắn vì đã chọn nhau.',
        },
        {
            name: 'Hà My',
            message: 'Chúc hai bạn một đời an vui, luôn giữ được sự lãng mạn và những quan tâm nhỏ bé dành cho nhau. Hạnh phúc thật nhiều nhé, Thanh và Nhung! 🤍',
        },
        {
            name: 'Quang Huy',
            message: 'Mừng hạnh phúc của Thanh và Nhung! Chúc hai bạn hôm nay, ngày mai và rất nhiều năm sau vẫn luôn là người bạn đồng hành tuyệt vời nhất của nhau.',
        },
    ].map(wish => ({ ...wish, isSample: true }));
    const nameInput = document.getElementById('wish-name');
    const messageInput = document.getElementById('wish-message');
    const lengthLabel = document.getElementById('wish-length');
    const list = document.getElementById('wishes-list');
    const count = document.getElementById('wishes-count');
    const previousButton = document.getElementById('wishes-prev');
    const nextButton = document.getElementById('wishes-next');
    const pageLabel = document.getElementById('wishes-page');
    const pageSize = 4;
    let currentPage = 0;
    let sharedWishes = [];
    let refreshVersion = 0;
    let submitting = false;
    let pendingSubmission;
    const submitButton = form.querySelector('button[type="submit"]');
    const status = document.getElementById('wishes-status');
    const emptyState = document.getElementById('wishes-empty').cloneNode(true);
    const dateFormat = new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
    });

    function isWish(wish) {
        return wish &&
            typeof wish.name === 'string' && wish.name.trim().length > 0 && wish.name.length <= 80 &&
            typeof wish.message === 'string' && wish.message.trim().length > 0 && wish.message.length <= 1000 &&
            typeof wish.createdAt === 'string' && Number.isFinite(Date.parse(wish.createdAt));
    }

    // Preserve old entries on their original device without publishing them automatically.
    function readLocalWishes() {
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
            return Array.isArray(saved) ? saved.filter(isWish) : [];
        } catch {
            return [];
        }
    }

    function renderGuestbook(resetPage = false) {
        renderWishes([...sharedWishes, ...readLocalWishes().map(wish => ({ ...wish, isLocal: true }))], resetPage);
    }

    function showStatus(message, state) {
        status.textContent = message;
        status.dataset.state = state;
    }

    function renderWishes(wishes, resetPage = false) {
        const displayedWishes = [...wishes, ...sampleWishes];
        const pages = Math.max(1, Math.ceil(displayedWishes.length / pageSize));
        currentPage = resetPage ? 0 : Math.min(currentPage, pages - 1);
        const visibleWishes = displayedWishes.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
        const cards = document.createDocumentFragment();
        for (const wish of visibleWishes) {
            const card = document.createElement('article');
            card.className = 'wish-card';

            const heading = document.createElement('div');
            heading.className = 'wish-card-heading';
            const avatar = document.createElement('span');
            avatar.className = 'wish-avatar';
            avatar.setAttribute('aria-hidden', 'true');
            avatar.textContent = wish.name.trim().split(/\s+/).filter(Boolean)
                .filter((part, index, parts) => index === 0 || index === parts.length - 1)
                .map(part => Array.from(part)[0]).join('').toLocaleUpperCase('vi-VN');

            const author = document.createElement('h4');
            author.className = 'wish-author';
            author.textContent = wish.name;
            heading.append(avatar, author);

            const message = document.createElement('p');
            message.className = 'wish-message';
            message.textContent = wish.message;
            const detail = document.createElement(wish.isSample ? 'span' : 'time');
            detail.className = 'wish-meta';
            if (wish.isSample) {
                detail.textContent = 'Lời chúc mẫu';
            } else {
                detail.dateTime = wish.createdAt;
                detail.textContent = dateFormat.format(new Date(wish.createdAt));
                if (wish.isLocal) detail.textContent += ' · Chỉ lưu trên thiết bị này';
            }
            card.append(heading, message, detail);
            cards.append(card);
        }
        list.replaceChildren(displayedWishes.length ? cards : emptyState.cloneNode(true));
        count.textContent = `${displayedWishes.length} lời chúc`;
        pageLabel.textContent = `Trang ${currentPage + 1} / ${pages}`;
        previousButton.disabled = currentPage === 0;
        nextButton.disabled = currentPage >= pages - 1;
    }

    async function refreshWishes() {
        const version = ++refreshVersion;
        try {
            const response = await fetch('/api/wishes', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
            if (!response.ok) throw new Error('Could not load guestbook');
            const { wishes } = await response.json();
            if (!Array.isArray(wishes)) throw new Error('Invalid guestbook response');
            if (version !== refreshVersion) return;
            sharedWishes = wishes.filter(isWish);
            renderGuestbook();
            if (status.dataset.state === 'load-error') showStatus('', '');
        } catch {
            if (version === refreshVersion && !submitting && !status.textContent) {
                showStatus('Chưa tải được lời chúc từ máy chủ. Vui lòng tải lại trang để thử lại.', 'load-error');
            }
        }
    }

    for (const input of [nameInput, messageInput]) {
        input.addEventListener('input', () => {
            input.setCustomValidity('');
            input.removeAttribute('aria-invalid');
            if (input === messageInput) {
                lengthLabel.textContent = `${messageInput.value.length} / 1000 ký tự`;
            }
        });
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submitting) return;
        const name = nameInput.value.trim();
        const message = messageInput.value.trim();
        nameInput.setCustomValidity(!name ? 'Bạn vui lòng nhập tên.' : name.length > 80 ? 'Tên tối đa 80 ký tự.' : '');
        messageInput.setCustomValidity(!message ? 'Bạn vui lòng nhập lời chúc.' : message.length > 1000 ? 'Lời chúc tối đa 1000 ký tự.' : '');

        for (const input of [nameInput, messageInput]) {
            if (!input.validity.valid) input.setAttribute('aria-invalid', 'true');
            else input.removeAttribute('aria-invalid');
        }
        if (!form.reportValidity()) return;

        submitting = true;
        submitButton.disabled = true;
        nameInput.readOnly = messageInput.readOnly = true;
        showStatus('Đang gửi lời chúc…', '');
        try {
            if (pendingSubmission?.name !== name || pendingSubmission?.message !== message) {
                pendingSubmission = { id: crypto.randomUUID(), name, message };
            }
            const response = await fetch('/api/wishes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pendingSubmission),
                signal: AbortSignal.timeout(10000),
            });
            if (response.status === 429) {
                showStatus('Bạn đã gửi quá nhiều lời chúc. Vui lòng thử lại sau ít phút.', 'error');
                return;
            }
            if (!response.ok) throw new Error('Could not save wish');
            const { wish } = await response.json();
            if (!isWish(wish) || wish.id !== pendingSubmission.id) throw new Error('Invalid guestbook response');
            pendingSubmission = undefined;
            ++refreshVersion;
            sharedWishes = [wish, ...sharedWishes.filter(entry => entry.id !== wish.id)];
            renderGuestbook(true);
            form.reset();
            lengthLabel.textContent = '0 / 1000 ký tự';
            showStatus('Đã gửi lời chúc vào sổ chung. Thanh và Nhung cảm ơn bạn!', 'success');
            void refreshWishes();
        } catch {
            showStatus('Chưa xác nhận được lời chúc đã lưu. Nội dung bạn nhập vẫn được giữ lại; vui lòng kiểm tra rồi thử lại.', 'error');
        } finally {
            submitting = false;
            submitButton.disabled = false;
            nameInput.readOnly = messageInput.readOnly = false;
        }
    });

    function changePage(direction) {
        currentPage = Math.max(0, currentPage + direction);
        renderGuestbook();
        list.focus({ preventScroll: true });
        list.scrollIntoView({
            block: 'start',
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    }
    previousButton.addEventListener('click', () => changePage(-1));
    nextButton.addEventListener('click', () => changePage(1));

    window.addEventListener('storage', event => {
        if (event.key === storageKey || event.key === null) renderGuestbook();
    });
    window.addEventListener('focus', () => { if (!submitting) void refreshWishes(); });
    renderGuestbook();
    void refreshWishes();
})();
