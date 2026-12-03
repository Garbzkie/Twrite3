(async function () {
    const ownerRentLink = document.querySelector("#owner-rent-nav");
    const ownerRentCallToAction = document.querySelector("#owner-rent-cta");
    const loginLink = document.querySelector("#login-nav");
    const logoutLink = document.querySelector("#logout-nav");
    const ownerOnlyContent = document.querySelector("[data-owner-only]");
    const authenticatedContent = document.querySelector("[data-authenticated-only]");
    const studentContent = document.querySelector("[data-student-only]");
    const ownerContent = document.querySelector("[data-owner-content]");
    const adminContent = document.querySelector("[data-admin-only]");
    const mobileMenuButton = document.querySelector(".mobile-menu-button");
    const primaryNavigation = document.querySelector(".primary-nav");

    function showPrototypeError(error) {
        const notice = document.createElement("p");
        notice.className = "api-error-banner";
        notice.setAttribute("role", "alert");
        notice.textContent = `RENTME local data error: ${error.message}`;
        document.body.prepend(notice);
    }

    try {
        const { user } = await RentMeAPI.request("/api/auth/me");
        const isOwner = user && user.role === "owner";
        const isStudent = user && user.role === "student";
        const isAdmin = user && user.role === "admin";

        if (ownerRentLink) ownerRentLink.hidden = !isOwner;
        if (ownerRentCallToAction) ownerRentCallToAction.hidden = !isOwner;
        if (loginLink) loginLink.hidden = Boolean(user);
        if (logoutLink) logoutLink.hidden = !user;
        if (ownerOnlyContent && isOwner) ownerOnlyContent.hidden = false;
        if (studentContent && isStudent) studentContent.hidden = false;
        if (ownerContent && isOwner) ownerContent.hidden = false;
        if (adminContent && isAdmin) adminContent.hidden = false;
        if (authenticatedContent && user) authenticatedContent.hidden = false;

        if (primaryNavigation && !primaryNavigation.querySelector('a[href="forum.html"]')) {
            const forumLink = document.createElement("a");
            forumLink.className = "nav-link";
            forumLink.href = "forum.html";
            forumLink.textContent = "Forum";
            const contactLink = primaryNavigation.querySelector('a[href="contact.html"]');
            if (contactLink) primaryNavigation.insertBefore(forumLink, contactLink);
        }

        if (user && primaryNavigation && !primaryNavigation.querySelector(".account-dashboard-link")) {
            const dashboardLink = document.createElement("a");
            dashboardLink.className = "nav-link account-dashboard-link";
            dashboardLink.href = isOwner ? "owner-dashboard.html" : isAdmin ? "admin-dashboard.html" : "profile.html";
            dashboardLink.textContent = isOwner ? "Owner Dashboard" : isAdmin ? "Admin Dashboard" : "Student Dashboard";
            primaryNavigation.insertBefore(dashboardLink, loginLink || logoutLink);
        }

        if (mobileMenuButton && primaryNavigation) {
            const closeMobileNavigation = () => {
                mobileMenuButton.setAttribute("aria-expanded", "false");
                mobileMenuButton.setAttribute("aria-label", "Open navigation");
                primaryNavigation.classList.remove("is-open");
            };
            const mobileMoreButton = document.querySelector("#mobile-more-button");
            if (mobileMoreButton) mobileMoreButton.addEventListener("click", () => mobileMenuButton.click());
            mobileMenuButton.addEventListener("click", () => {
                const isOpen = mobileMenuButton.getAttribute("aria-expanded") === "true";
                mobileMenuButton.setAttribute("aria-expanded", String(!isOpen));
                mobileMenuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
                primaryNavigation.classList.toggle("is-open", !isOpen);
            });
            primaryNavigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMobileNavigation));
            document.addEventListener("click", (event) => {
                if (!event.target.closest(".site-header, #mobile-more-button")) closeMobileNavigation();
            });
            document.addEventListener("keydown", (event) => {
                if (event.key === "Escape") {
                    closeMobileNavigation();
                    mobileMenuButton.focus();
                }
            });
            window.addEventListener("resize", () => {
                if (window.innerWidth > 680) closeMobileNavigation();
            });
        }

        if (logoutLink) {
            logoutLink.addEventListener("click", async (event) => {
                event.preventDefault();
                try {
                    await RentMeAPI.request("/api/auth/logout", { method: "POST" });
                    window.location.href = "index.html";
                } catch (error) {
                    showPrototypeError(error);
                }
            });
        }

        if (ownerOnlyContent && !isOwner) {
            window.location.replace("login.html?account=landlord");
            return;
        }
        if (studentContent && !isStudent) {
            window.location.replace("login.html?account=student");
            return;
        }
        if (ownerContent && !isOwner) {
            window.location.replace("login.html?account=landlord");
            return;
        }
        if (adminContent && !isAdmin) {
            window.location.replace("login.html?account=admin");
            return;
        }
        if (authenticatedContent && !user) {
            window.location.replace("login.html?account=student&returnTo=findlodging.html");
            return;
        }
        const chatContent = document.querySelector('[data-portal="chat"]');
        if (chatContent && !user) {
            window.location.replace("login.html?account=student");
            return;
        }
        if (chatContent && user && !["student", "owner"].includes(user.role)) {
            window.location.replace("index.html");
            return;
        }
    } catch (error) {
        showPrototypeError(error);
    }
}());
