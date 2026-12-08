function initPageLoader() {
    const loader = document.getElementById("pageLoader");
    if (!loader) return;

    // Wait only for the first 8 visible images (your 5 marquee cards + top projects),
    // skipping cloned marquee groups and hidden modal images
    const firstImages = Array.from(document.querySelectorAll("img"))
        .filter(
            (img) =>
                !img.closest(".detail-modal-backdrop") &&
                !img.closest('[aria-hidden="true"]')
        )
        .slice(0, 8);

    const waitForImage = (img) => {
        const decodeImage = () => (img.decode ? img.decode().catch(() => { }) : Promise.resolve());

        if (img.complete && img.naturalWidth > 0) {
            return decodeImage();
        }

        return new Promise((resolve) => {
            const done = () => decodeImage().finally(resolve);
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", resolve, { once: true });
        });
    };

    // Safety cap (2.5s) so visitors on slow connections aren't stuck on a spinner
    const maxWait = new Promise((resolve) => setTimeout(resolve, 2500));

    Promise.race([
        Promise.all(firstImages.map(waitForImage)),
        maxWait
    ]).then(() => {
        loader.classList.add("is-hidden");
    });
}

initPageLoader();

function initMarquee(copies = 2) {
    const track = document.querySelector(".marquee-track");
    const originalGroup = track?.querySelector(".marquee-group");
    if (!track || !originalGroup) return;

    for (let i = 0; i < copies; i++) {
        const clone = originalGroup.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.querySelectorAll("img").forEach((img) => {
            img.alt = "";
        });
        track.appendChild(clone);
    }
}

initMarquee(2);

(function () {
    const overlay = document.querySelector(".scroll-blur-overlay");
    let hideTimeout = null;

    document.addEventListener("click", function (event) {
        const trigger = event.target.closest('a[href="#top"]');
        if (!trigger) return;

        event.preventDefault();

        const startY = window.scrollY || window.pageYOffset;
        if (startY <= 0) return;

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReducedMotion) {
            window.scrollTo(0, 0);
            return;
        }

        const duration = 1450;
        const startTime = performance.now();

        clearTimeout(hideTimeout);
        trigger.classList.add("is-fading");

        if (overlay) {
            overlay.style.transition = "opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1)";
            overlay.style.opacity = "1";
        }

        function easeInOutCubic(t) {
            return t < 0.5
                ? 4 * t * t * t
                : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }

        function step(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = easeInOutCubic(progress);

            window.scrollTo(0, Math.round(startY * (1 - eased)));

            // Smoothly fade out over the last 25% of the scroll
            if (overlay) {
                const fadeStart = 0.75;
                if (progress > fadeStart) {
                    const fadeProgress = (progress - fadeStart) / (1 - fadeStart);
                    overlay.style.transition = "none";
                    overlay.style.opacity = String(Math.max(0, 1 - fadeProgress));
                }
            }

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                if (overlay) {
                    overlay.style.opacity = "0";
                    overlay.style.transition = "";
                }
                hideTimeout = setTimeout(function () {
                    trigger.classList.remove("is-fading");
                }, 500);
            }
        }

        requestAnimationFrame(step);
    });
})();

(function () {
    const backdrop = document.getElementById("detailModalBackdrop");
    const detailModal = document.querySelector(".detail-modal");
    detailModal.addEventListener("scroll", () => {
        detailModal.classList.toggle("is-scrolled", detailModal.scrollTop > 8);
    });
    const content = document.getElementById("detailModalContent");
    const closeBtn = document.getElementById("detailModalClose");
    let lastFocusedTrigger = null;

    function openModal(templateId, triggerEl) {
        const tpl = document.getElementById(templateId);
        if (!tpl) return;

        lastFocusedTrigger = triggerEl || document.activeElement;
        content.innerHTML = "";
        content.appendChild(tpl.content.cloneNode(true));

        backdrop.classList.add("is-open");
        detailModal.scrollTop = 0;
        detailModal.classList.remove("is-scrolled");
        backdrop.setAttribute("aria-hidden", "false");
        document.documentElement.style.overflow = "hidden";
        closeBtn.focus();
    }

    function closeModal() {
        if (!backdrop.classList.contains("is-open")) return;

        backdrop.classList.remove("is-open");
        backdrop.setAttribute("aria-hidden", "true");
        document.documentElement.style.overflow = "";

        if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
            lastFocusedTrigger.focus();
        }
    }

    const initialHash = window.location.hash.replace(/^#/, "");
    if (initialHash && document.getElementById(initialHash)) {
        openModal(initialHash, null);
    }

    window.addEventListener("hashchange", function () {
        const hashId = window.location.hash.replace(/^#/, "");
        if (hashId && document.getElementById(hashId)) {
            openModal(hashId, null);
        }
    });

    document.addEventListener("click", function (e) {
        const trigger = e.target.closest("[data-modal-target]");
        if (trigger) {
            e.preventDefault();
            openModal(trigger.getAttribute("data-modal-target"), trigger);
            return;
        }

        if (e.target === backdrop) {
            closeModal();
        }
    });

    closeBtn.addEventListener("click", closeModal);

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            closeModal();
        }
    });
})();

window.addEventListener('DOMContentLoaded', () => {
    const openModalFromHash = () => {
        const targetId = window.location.hash.slice(1);
        if (!targetId) return;

        const trigger = Array.from(
            document.querySelectorAll('[data-modal-target]')
        ).find((el) => el.dataset.modalTarget === targetId);

        if (trigger) {
            trigger.click();
        }
    };

    openModalFromHash();
    window.addEventListener('hashchange', openModalFromHash);
});