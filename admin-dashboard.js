(async function () {
    const root = document.querySelector("#admin-main");
    if (!root) return;

    const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
    const amount = (value) => `₱${Number(value || 0).toLocaleString()}`;
    const formatDate = (value) => value
        ? new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: "UTC" })
        : "—";

    async function render() {
        const [dashboard, { user }] = await Promise.all([
            RentMeAPI.request("/api/admin/dashboard"),
            RentMeAPI.request("/api/auth/me")
        ]);
        const pendingUnits = dashboard.adminRequests;
        const pendingRentals = dashboard.rentalRequests.filter((request) => request.status === "pending");
        const pendingReservations = dashboard.reservations.filter((reservation) => reservation.status === "pending");
        const activeRentals = dashboard.rentalRequests.filter((request) => request.status === "approved");
        const unpaidPayments = dashboard.payments.filter((payment) => payment.status === "due");
        const activity = [
            ...dashboard.rentalRequests.map((request) => ({
                id: request.id,
                kind: "Rental",
                status: request.status,
                roomName: request.room_name,
                studentName: request.student_name,
                studentEmail: request.student_email,
                payment: dashboard.payments.filter((payment) => payment.requestId === request.id)
                    .sort((a, b) => b.dueDate.localeCompare(a.dueDate))[0]
            })),
            ...dashboard.reservations.map((reservation) => ({
                id: reservation.id,
                kind: "Reservation",
                status: reservation.status,
                roomName: reservation.room_name,
                studentName: reservation.student_name,
                studentEmail: reservation.student_email,
                payment: dashboard.payments.find((payment) => payment.reservationId === reservation.id)
            }))
        ];

        document.querySelector("#admin-date").textContent = new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric"
        });
        document.querySelector("#metric-unit-requests").textContent = pendingUnits.length;
        document.querySelector("#metric-rental-requests").textContent = pendingRentals.length + pendingReservations.length;
        document.querySelector("#metric-rented-units").textContent = activeRentals.length;
        document.querySelector("#metric-unpaid-rent").textContent = unpaidPayments.length;
        document.querySelector("#unit-request-count").textContent = `${pendingUnits.length} pending`;
        document.querySelector("#review-count").textContent = `${dashboard.reviews.length} ${dashboard.reviews.length === 1 ? "review" : "reviews"}`;
        document.querySelector("#account-count").textContent = `${dashboard.users.length} accounts`;

        document.querySelector("#admin-request-list").innerHTML = pendingUnits.length
            ? pendingUnits.map((request) => `<article class="admin-request-card">
                <div class="admin-request-main">
                    <div class="admin-request-title"><img class="admin-request-photo" src="${escape(request.image_path)}" alt="" loading="lazy"><div><h3>${escape(request.name)}</h3><p>${escape(request.location)} · ${escape(request.property_type)}</p></div></div>
                    <span class="admin-status">Pending review</span>
                    <p class="admin-request-description">${escape(request.description)}</p>
                    <dl class="admin-request-meta">
                        <div><dt>Monthly rent</dt><dd>${amount(request.monthly_price)}</dd></div>
                        <div><dt>Owner</dt><dd>${escape(request.owner_name)}</dd></div>
                        <div><dt>Contact</dt><dd>${escape(request.owner_email)}</dd></div>
                        <div><dt>Requested</dt><dd>${formatDate(request.created_at)}</dd></div>
                    </dl>
                </div>
                <div class="admin-request-actions">
                    <button class="admin-approve-button" type="button" data-action="room-decision" data-decision="approve" data-id="${escape(request.id)}">Approve &amp; publish</button>
                    <button class="admin-reject-button" type="button" data-action="room-decision" data-decision="decline" data-id="${escape(request.id)}">Decline request</button>
                </div>
            </article>`).join("")
            : `<div class="admin-empty"><span aria-hidden="true">✓</span><h3>Queue is clear</h3><p>Owner room submissions will appear here for review.</p></div>`;

        document.querySelector("#admin-rental-table").innerHTML = activity.length
            ? `<table class="admin-table"><thead><tr><th>Room</th><th>Student</th><th>Request type</th><th>Status</th><th>Latest payment</th></tr></thead><tbody>${activity.map((item) => `<tr>
                <td><strong>${escape(item.roomName)}</strong></td>
                <td>${escape(item.studentName)}<small>${escape(item.studentEmail)}</small></td>
                <td>${escape(item.kind)}</td>
                <td>${escape(item.status)}</td>
                <td>${item.payment
                    ? `<span class="admin-payment ${item.payment.status === "paid" ? "is-paid" : "is-unpaid"}">${escape(item.payment.status)}</span><small>${amount(item.payment.amount)} · due ${formatDate(item.payment.dueDate)}</small>`
                    : `<span class="admin-payment is-unpaid">Not due</span><small>${item.status === "pending" ? "Awaiting owner decision" : "No payment recorded"}</small>`}</td>
            </tr>`).join("")}</tbody></table>`
            : `<div class="admin-empty admin-empty-compact"><p>No rental or payment records yet.</p></div>`;

        document.querySelector("#admin-review-list").innerHTML = dashboard.reviews.length
            ? dashboard.reviews.map((review) => `<article class="admin-review">
                <div><strong>${escape(review.name || "RENTME user")}</strong><span>${"★".repeat(Math.max(1, Math.min(5, Number(review.rating))))}</span></div>
                <p>${escape(review.body)}</p><button class="admin-reject-button" type="button" data-action="remove-review" data-id="${escape(review.id)}">Remove review</button>
            </article>`).join("")
            : `<div class="admin-empty admin-empty-compact"><p>No reviews have been posted yet.</p></div>`;

        document.querySelector("#admin-account-table").innerHTML = dashboard.users.length
            ? `<table class="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Account type</th><th>Status</th><th></th></tr></thead><tbody>${dashboard.users.map((account) => `<tr>
                <td><strong>${escape(account.name)}</strong></td><td>${escape(account.email)}</td><td>${escape(account.role)}</td>
                <td>${account.is_active ? "Active" : "Disabled"}</td>
                <td>${account.id === user.id ? "Current admin" : `<button class="admin-reject-button" type="button" data-action="account-status" data-id="${escape(account.id)}" data-active="${account.is_active ? "false" : "true"}">${account.is_active ? "Disable account" : "Enable account"}</button>`}</td>
            </tr>`).join("")}</tbody></table>`
            : `<div class="admin-empty admin-empty-compact"><p>No accounts have been registered.</p></div>`;
    }

    root.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-action]");
        if (!button) return;
        const { action, id, decision, active } = button.dataset;
        button.disabled = true;
        try {
            if (action === "room-decision") {
                await RentMeAPI.request(`/api/admin/admin-requests/${encodeURIComponent(id)}/decision`, {
                    method: "POST",
                    body: { decision }
                });
            } else if (action === "account-status") {
                await RentMeAPI.request(`/api/admin/users/${encodeURIComponent(id)}/status`, {
                    method: "PATCH",
                    body: { active: active === "true" }
                });
            } else if (action === "remove-review") {
                await RentMeAPI.request(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: "DELETE" });
            }
            await render();
        } catch (error) {
            button.disabled = false;
            const notice = document.querySelector("#admin-action-status");
            notice.textContent = error.message;
            notice.hidden = false;
        }
    });

    document.querySelectorAll(".admin-rail-nav a").forEach((link) => {
        link.addEventListener("click", () => {
            document.querySelector(".admin-rail-nav .is-current")?.classList.remove("is-current");
            link.classList.add("is-current");
        });
    });

    try {
        await render();
    } catch (error) {
        const notice = document.querySelector("#admin-action-status");
        notice.textContent = error.message;
        notice.hidden = false;
    }
}());
