
document.addEventListener("DOMContentLoaded", function () {
    initializePortfolioPage(document);
    initializeContinuousPages();
});

function initializeContinuousPages() {
    const main = document.querySelector("main");
    if (!main) return;

    const pageFiles = [
        "index.html",
        "resume.html",
        "timeline.html",
        "projects.html",
        "cad-models.html",
        "about.html",
        "contact.html"
    ];
    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    const currentIndex = pageFiles.indexOf(currentFile);
    if (currentIndex === -1) return;

    const pageOrder = pageFiles.slice(currentIndex).concat(pageFiles.slice(0, currentIndex));
    const loadedPages = new Map([[currentFile, main]]);
    let nextPageIndex = 1;
    let loading = null;

    main.classList.add("scroll-page");
    main.dataset.scrollPage = currentFile;

    const navigationLinks = Array.from(document.querySelectorAll(".nav-links a"));
    function updateActiveNavigation(page) {
        const activeFile = page.dataset.scrollPage;

        navigationLinks.forEach(function (link) {
            const isActive = new URL(link.href).pathname.split("/").pop() === activeFile;
            link.classList.toggle("active", isActive);
            if (isActive) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }

    updateActiveNavigation(main);

    const navigationObserver = "IntersectionObserver" in window
        ? new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) updateActiveNavigation(entry.target);
            });
        }, { rootMargin: "-40% 0px -40% 0px" })
        : null;

    if (navigationObserver) navigationObserver.observe(main);

    const sentinel = document.createElement("div");
    sentinel.className = "scroll-page-sentinel";
    sentinel.setAttribute("aria-hidden", "true");
    main.parentNode.insertBefore(sentinel, document.querySelector(".footer"));

    const loadStatus = document.createElement("p");
    loadStatus.className = "scroll-page-load-status";
    loadStatus.setAttribute("role", "status");
    loadStatus.setAttribute("aria-live", "polite");
    loadStatus.hidden = true;
    sentinel.parentNode.insertBefore(loadStatus, document.querySelector(".footer"));

    function reportLoadError(error) {
        console.error("Could not load the next portfolio page.", error);
        loadStatus.textContent = "The next page could not be loaded. Use a page link to try again.";
        loadStatus.hidden = false;
    }

    async function loadNextPage() {
        if (loading) return loading;
        if (nextPageIndex >= pageOrder.length) return;

        const filename = pageOrder[nextPageIndex];
        loading = (async function () {
            try {
                const response = await fetch(filename, { credentials: "same-origin" });
                if (!response.ok) {
                    throw new Error("Request for " + filename + " failed with status " + response.status + ".");
                }

                const pageDocument = new DOMParser().parseFromString(
                    await response.text(),
                    "text/html"
                );
                const sourceMain = pageDocument.querySelector("main");
                if (!sourceMain) {
                    throw new Error(filename + " does not contain a main element.");
                }

                const page = document.createElement("section");
                page.className = "scroll-page";
                page.dataset.scrollPage = filename;

                const content = document.createElement("div");
                content.className = sourceMain.className;
                while (sourceMain.firstChild) {
                    content.appendChild(sourceMain.firstChild);
                }
                page.appendChild(content);
                sentinel.parentNode.insertBefore(page, sentinel);
                if (navigationObserver) navigationObserver.observe(page);
                loadedPages.set(filename, page);
                nextPageIndex += 1;
                loadStatus.hidden = true;

                initializePortfolioPage(page);

                pageDocument.querySelectorAll('script[type="module"][src]').forEach(function (sourceScript) {
                    const moduleScript = document.createElement("script");
                    moduleScript.type = "module";
                    moduleScript.src = new URL(sourceScript.getAttribute("src"), response.url || window.location.href).href;
                    document.body.appendChild(moduleScript);
                });
            } finally {
                loading = null;
            }
        })();
        return loading;
    }

    async function loadThrough(filename) {
        while (!loadedPages.has(filename) && nextPageIndex < pageOrder.length) {
            await loadNextPage();
        }
        return loadedPages.get(filename);
    }

    function scrollToPage(page, hash) {
        const target = hash ? page.querySelector(hash) : page;
        if (!target) {
            throw new Error("The requested section " + hash + " was not found.");
        }
        target.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start"
        });
    }

    document.addEventListener("click", function (event) {
        const link = event.target.closest("a[href]");
        if (!link || link.target || link.hasAttribute("download")) return;

        const url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        const filename = url.pathname.split("/").pop();
        if (!pageFiles.includes(filename)) return;

        event.preventDefault();
        loadThrough(filename).then(function (page) {
            if (page) scrollToPage(page, url.hash);
        }).catch(reportLoadError);
    });

    if ("IntersectionObserver" in window) {
        const pageObserver = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
                loadNextPage().catch(reportLoadError);
            }
        }, { rootMargin: "400px 0px" });
        pageObserver.observe(sentinel);
    } else {
        window.addEventListener("scroll", function () {
            if (sentinel.getBoundingClientRect().top < window.innerHeight + 400) {
                loadNextPage().catch(reportLoadError);
            }
        }, { passive: true });
    }
}

function initializePortfolioPage(root) {

    // ====================================
    // MINIMAL CUSTOM POINTER
    // ====================================

    if (root === document && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const cursorHalo = document.createElement("div");
        const cursorDot = document.createElement("div");
        cursorHalo.className = "cursor-halo";
        cursorDot.className = "cursor-dot";
        document.body.appendChild(cursorHalo);
        document.body.appendChild(cursorDot);

        const pointerX = window.innerWidth / 2;
        const pointerY = window.innerHeight / 2;
        let cursorReady = false;

        cursorHalo.style.left = pointerX + "px";
        cursorHalo.style.top = pointerY + "px";
        cursorDot.style.left = pointerX + "px";
        cursorDot.style.top = pointerY + "px";

        document.addEventListener("pointermove", function (event) {
            cursorReady = true;
            cursorHalo.style.left = event.clientX + "px";
            cursorHalo.style.top = event.clientY + "px";
            cursorDot.style.left = event.clientX + "px";
            cursorDot.style.top = event.clientY + "px";
            document.body.classList.add("custom-cursor-enabled");
            cursorHalo.style.opacity = "1";
            cursorDot.style.opacity = "1";
        });

        document.addEventListener("pointerover", function (event) {
            if (event.target.closest("a, button, [role='button']")) {
                cursorHalo.classList.add("is-interactive");
            }
        });

        document.addEventListener("pointerout", function (event) {
            const relatedTarget = event.relatedTarget;
            if (event.target.closest("a, button, [role='button']") &&
                (!relatedTarget || !relatedTarget.closest ||
                    !relatedTarget.closest("a, button, [role='button']"))) {
                cursorHalo.classList.remove("is-interactive");
            }
        });

        document.addEventListener("pointerdown", function () {
            cursorHalo.classList.add("is-pressed");
        });

        document.addEventListener("pointerup", function () {
            cursorHalo.classList.remove("is-pressed");
        });

        document.addEventListener("mouseleave", function () {
            cursorHalo.style.opacity = "0";
            cursorDot.style.opacity = "0";
            document.body.classList.remove("custom-cursor-enabled");
        });

        document.addEventListener("mouseenter", function () {
            if (cursorReady) {
                document.body.classList.add("custom-cursor-enabled");
                cursorHalo.style.opacity = "1";
                cursorDot.style.opacity = "1";
            }
        });
    }

    // ====================================
    // DARK / LIGHT THEME
    // ====================================

    const themeButton = root.querySelector(".theme-toggle");

    function updateThemeButton() {
        if (!themeButton) return;

        const isDark = document.documentElement.classList.contains("dark-theme");

        themeButton.textContent = isDark ? "☀ Light" : "☾ Dark";
    }

    updateThemeButton();

    if (themeButton) {
        themeButton.addEventListener("click", function () {

            const isDark = document.documentElement.classList.toggle("dark-theme");

            try {
                localStorage.setItem(
                    "portfolio-theme",
                    isDark ? "dark" : "light"
                );
            } catch (error) {
                console.warn("Theme preference could not be saved.");
            }

            updateThemeButton();
        });
    }

    // ====================================
    // MOBILE NAVIGATION
    // ====================================

    const menuButton = root.querySelector(".menu-toggle");
    const navLinks = root.querySelector(".nav-links");

    if (menuButton && navLinks) {

        menuButton.addEventListener("click", function () {

            const isOpen = navLinks.classList.toggle("open");

            menuButton.setAttribute("aria-expanded", isOpen);
            menuButton.textContent = isOpen ? "✕" : "☰";
        });

        // Close menu after clicking a navigation link

        navLinks.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {

                navLinks.classList.remove("open");
                menuButton.setAttribute("aria-expanded", "false");
                menuButton.textContent = "☰";

            });

        });

    }

    // ====================================
    // GOKART PHOTO ALBUM
    // ====================================

    root.querySelectorAll(".gokart-stack").forEach(function (stack) {
        const cardSelector = stack.classList.contains("robotics-stack")
            ? ".robotics-card"
            : ".gokart-card";
        const cards = Array.from(stack.querySelectorAll(cardSelector));
        const album = stack.closest(".gokart-album");
        const counter = album ? album.querySelector(".gokart-counter") : null;
        cards.forEach(function (card, index) {
            card.dataset.albumIndex = String(index);
        });

        function updateStack() {
            const activeCards = Array.from(stack.querySelectorAll(cardSelector));

            activeCards.forEach(function (card, index) {
                const offset = index;
                card.style.zIndex = String(activeCards.length - index);
                card.style.opacity = index < 5 ? "1" : "0";
                card.style.pointerEvents = index === 0 ? "auto" : "none";
                card.style.transform =
                    "translate(" + (offset * 7) + "px, " +
                    (offset * 7) + "px) rotate(" +
                    ((index - 1) * 0.8) + "deg)";
                card.setAttribute("aria-hidden", index === 0 ? "false" : "true");
            });

            if (counter && activeCards.length) {
                const caption = activeCards[0].dataset.caption || "Project photo";
                const position = Number(activeCards[0].dataset.albumIndex) + 1;
                counter.textContent = position + " / " + activeCards.length + " — " + caption;
            }
        }

        cards.forEach(function (card) {
            card.addEventListener("click", function (event) {
                const activeCards = Array.from(stack.querySelectorAll(cardSelector));
                if (!activeCards.length) return;

                const rect = card.getBoundingClientRect();
                const clickedLeftSide = event.clientX < rect.left + (rect.width / 2);
                if (clickedLeftSide) {
                    stack.insertBefore(activeCards[activeCards.length - 1], activeCards[0]);
                } else {
                    stack.appendChild(activeCards[0]);
                }

                updateStack();
            });
        });

        stack.addEventListener("keydown", function (event) {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

            const activeCards = Array.from(stack.querySelectorAll(cardSelector));
            if (!activeCards.length) return;

            if (event.key === "ArrowLeft") {
                stack.insertBefore(activeCards[activeCards.length - 1], activeCards[0]);
            } else {
                stack.appendChild(activeCards[0]);
            }

            updateStack();
        });

        updateStack();
    });

    // ====================================
    // CAD MODEL GALLERY
    // ====================================

    const cadGallery = root.querySelector(".cad-gallery");

    if (cadGallery) {
        const modelCards = Array.from(cadGallery.querySelectorAll(".cad-model-card"));
        const filterButtons = Array.from(cadGallery.querySelectorAll(".cad-filter"));
        const searchInput = cadGallery.querySelector(".cad-search input");
        const resultCount = cadGallery.querySelector(".cad-result-count");
        const emptyState = cadGallery.querySelector(".cad-empty-state");
        const viewer = root.querySelector(".cad-lightbox");
        const viewerImage = viewer.querySelector(".cad-viewer-image");
        const viewerTitle = viewer.querySelector("#cad-viewer-title");
        const viewerDescription = viewer.querySelector(".cad-viewer-description");
        const viewerCount = viewer.querySelector(".cad-viewer-count");
        const visibleModels = function () {
            return modelCards.filter(function (card) {
                return !card.hidden;
            });
        };
        let activeFilter = "all";
        let activeModelIndex = 0;

        function updateGallery() {
            const query = searchInput.value.trim().toLowerCase();

            modelCards.forEach(function (card) {
                const matchesFilter = activeFilter === "all" ||
                    card.dataset.category === activeFilter;
                const matchesSearch = !query ||
                    (card.dataset.title + " " + card.dataset.description)
                        .toLowerCase()
                        .includes(query);
                card.hidden = !matchesFilter || !matchesSearch;
            });

            const count = visibleModels().length;
            resultCount.textContent = count + (count === 1 ? " model" : " models");
            emptyState.hidden = count !== 0;
        }

        function showModel(index) {
            const models = visibleModels();
            if (!models.length) return;

            activeModelIndex = (index + models.length) % models.length;
            const card = models[activeModelIndex];
            const image = card.querySelector("img");
            viewerImage.src = image.src;
            viewerImage.alt = image.alt;
            viewerTitle.textContent = card.dataset.title;
            viewerDescription.textContent = card.dataset.description;
            viewerCount.textContent = (activeModelIndex + 1) + " / " + models.length;
        }

        modelCards.forEach(function (card) {
            card.addEventListener("click", function () {
                if (card.dataset.viewerTarget) {
                    const targetViewer = root.querySelector("#" + card.dataset.viewerTarget);
                    if (!targetViewer) {
                        console.error("Could not find CAD viewer:", card.dataset.viewerTarget);
                        return;
                    }

                    targetViewer.scrollIntoView({
                        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                        block: "start"
                    });
                    targetViewer.querySelector(".cad-load-button").focus({ preventScroll: true });
                    return;
                }

                const models = visibleModels();
                activeModelIndex = models.indexOf(card);
                showModel(activeModelIndex);
                viewer.showModal();
            });
        });

        filterButtons.forEach(function (button) {
            button.addEventListener("click", function () {
                activeFilter = button.dataset.filter;
                filterButtons.forEach(function (filterButton) {
                    const isActive = filterButton === button;
                    filterButton.classList.toggle("is-active", isActive);
                    filterButton.setAttribute("aria-pressed", String(isActive));
                });
                updateGallery();
            });
        });

        searchInput.addEventListener("input", updateGallery);

        viewer.querySelector(".cad-viewer-close").addEventListener("click", function () {
            viewer.close();
        });

        viewer.querySelectorAll("[data-cad-step]").forEach(function (button) {
            button.addEventListener("click", function () {
                showModel(activeModelIndex + Number(button.dataset.cadStep));
            });
        });

        viewer.addEventListener("click", function (event) {
            if (event.target === viewer) viewer.close();
        });

        viewer.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                event.preventDefault();
                viewer.close();
                return;
            }
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            showModel(activeModelIndex + (event.key === "ArrowRight" ? 1 : -1));
        });

        updateGallery();
    }

    // ====================================
    // CAREER TIMELINE
    // ====================================

    const timeline = root.querySelector(".timeline-page");

    if (timeline) {
        const filters = Array.from(timeline.querySelectorAll(".timeline-filter"));
        const entries = Array.from(timeline.querySelectorAll(".timeline-entry"));
        const yearSections = Array.from(timeline.querySelectorAll(".timeline-year"));
        const yearButtons = Array.from(timeline.querySelectorAll("[data-year-target]"));
        const resultCount = timeline.querySelector(".timeline-result-count");
        const progress = timeline.querySelector(".timeline-progress");
        const progressFill = progress.querySelector("span");
        const heroMark = timeline.querySelector(".timeline-hero-mark");
        let activeFilter = "all";
        let activeYear = "";
        let progressFrame = 0;

        if (heroMark) {
            heroMark.addEventListener("pointermove", function (event) {
                const bounds = heroMark.getBoundingClientRect();
                const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                const angle = Math.atan2(
                    event.clientY - bounds.top - bounds.height / 2,
                    event.clientX - bounds.left - bounds.width / 2
                ) * 180 / Math.PI;
                heroMark.style.setProperty("--mark-tilt-x", (-y * 8) + "deg");
                heroMark.style.setProperty("--mark-tilt-y", (x * 8) + "deg");
                heroMark.style.setProperty("--gear-rotation-large", angle + "deg");
                heroMark.style.setProperty("--gear-rotation-small", (-angle * 1.5) + "deg");
            });

            heroMark.addEventListener("pointerleave", function () {
                heroMark.style.removeProperty("--mark-tilt-x");
                heroMark.style.removeProperty("--mark-tilt-y");
                heroMark.style.removeProperty("--gear-rotation-large");
                heroMark.style.removeProperty("--gear-rotation-small");
            });

            heroMark.addEventListener("click", function () {
                const isOrbiting = heroMark.classList.toggle("is-orbiting");
                const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                heroMark.setAttribute("aria-pressed", String(isOrbiting));
                heroMark.setAttribute(
                    "aria-label",
                    isOrbiting
                        ? reducedMotion ? "Turn off the orbit highlight" : "Stop the orbit animation"
                        : reducedMotion ? "Turn on the orbit highlight" : "Start the orbit animation"
                );
                heroMark.querySelector(".timeline-mark-hint").textContent =
                    isOrbiting
                        ? reducedMotion ? "Click to reset" : "Click to pause"
                        : reducedMotion ? "Click to highlight" : "Click to orbit";
            });
        }

        function setActiveYear(year) {
            activeYear = year;
            yearButtons.forEach(function (button) {
                const isActive = button.dataset.yearTarget === year;
                button.classList.toggle("is-active", isActive);
                button.setAttribute("aria-pressed", String(isActive));
            });
        }

        function updateTimeline() {
            entries.forEach(function (entry) {
                entry.hidden = activeFilter !== "all" &&
                    entry.dataset.category !== activeFilter;
            });

            let visibleCount = 0;
            yearSections.forEach(function (section) {
                const hasVisibleEntry = Array.from(section.querySelectorAll(".timeline-entry"))
                    .some(function (entry) {
                        return !entry.hidden;
                    });
                section.hidden = !hasVisibleEntry;
                if (hasVisibleEntry) {
                    visibleCount += section.querySelectorAll(".timeline-entry:not([hidden])").length;
                }
            });

            resultCount.textContent = visibleCount +
                (visibleCount === 1 ? " milestone" : " milestones");
            yearButtons.forEach(function (button) {
                const section = timeline.querySelector("#timeline-" + button.dataset.yearTarget);
                button.disabled = section.hidden;
            });

            if (activeYear && timeline.querySelector("#timeline-" + activeYear).hidden) {
                const firstVisibleYear = yearSections.find(function (section) {
                    return !section.hidden;
                });
                setActiveYear(firstVisibleYear ? firstVisibleYear.dataset.timelineYear : "");
            }
        }

        filters.forEach(function (button) {
            button.addEventListener("click", function () {
                activeFilter = button.dataset.timelineFilter;
                filters.forEach(function (filterButton) {
                    const isActive = filterButton === button;
                    filterButton.classList.toggle("is-active", isActive);
                    filterButton.setAttribute("aria-pressed", String(isActive));
                });
                updateTimeline();
            });
        });

        yearButtons.forEach(function (button) {
            button.addEventListener("click", function () {
                const targetYear = button.dataset.yearTarget;
                setActiveYear(targetYear);
                timeline.querySelector("#timeline-" + targetYear).scrollIntoView({
                    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                    block: "start"
                });
            });
        });

        function updateProgress() {
            progressFrame = 0;
            const availableScroll = Math.max(0, timeline.offsetHeight - window.innerHeight);
            const amountScrolled = Math.max(0, -timeline.getBoundingClientRect().top);
            const percent = availableScroll
                ? Math.min(100, Math.round(amountScrolled / availableScroll * 100))
                : 0;
            progressFill.style.width = percent + "%";
            progress.setAttribute("aria-valuenow", String(percent));
        }

        window.addEventListener("scroll", function () {
            if (progressFrame) return;
            progressFrame = window.requestAnimationFrame(updateProgress);
        }, { passive: true });
        window.addEventListener("resize", updateProgress);

        if ("IntersectionObserver" in window) {
            const yearObserver = new IntersectionObserver(function (observedYears) {
                const currentYear = observedYears.find(function (item) {
                    return item.isIntersecting && !item.target.hidden;
                });
                if (currentYear) setActiveYear(currentYear.target.dataset.timelineYear);
            }, { rootMargin: "-35% 0px -55% 0px" });

            yearSections.forEach(function (section) {
                yearObserver.observe(section);
            });

            const entryObserver = new IntersectionObserver(function (observedEntries) {
                observedEntries.forEach(function (item) {
                    if (item.isIntersecting) {
                        item.target.classList.add("is-visible");
                        entryObserver.unobserve(item.target);
                    }
                });
            }, { threshold: 0.12 });

            entries.forEach(function (entry) {
                entryObserver.observe(entry);
            });
        } else {
            entries.forEach(function (entry) {
                entry.classList.add("is-visible");
            });
        }

        timeline.classList.add("timeline-ready");
        setActiveYear("2022");
        updateTimeline();
        updateProgress();
    }

}
