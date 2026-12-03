(function () {
    const root = document.querySelector("#portal-content");
    if (!root) return;

    const page = document.querySelector("[data-portal]").dataset.portal;
    const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
    const date = (value) => value
        ? new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: "UTC" })
        : "Not set";
    const amount = (value) => `₱${Number(value || 0).toLocaleString()}`;
    let chatTimer;
    let selectedConversation = new URLSearchParams(window.location.search).get("conversation");
    let forumUser = null;

    function showError(error) {
        root.innerHTML = `<p class="api-error-banner" role="alert">${escape(error.message)}</p>`;
    }

    function latestPayment(payments, requestId, reservationId) {
        return payments
            .filter((payment) => requestId ? payment.requestId === requestId : payment.reservationId === reservationId)
            .sort((a, b) => b.dueDate.localeCompare(a.dueDate))[0];
    }

    async function renderProfile() {
        const data = await RentMeAPI.request("/api/student/dashboard");
        const rows = [
            ...data.rentalRequests.map((request) => ({ ...request, kind: "Rental", payment: latestPayment(data.payments, request.id, null) })),
            ...data.reservations.map((request) => ({ ...request, kind: "Reservation", payment: latestPayment(data.payments, null, request.id) }))
        ].sort((a, b) => b.created_at.localeCompare(a.created_at));

        root.innerHTML = rows.length
            ? `<section class="portal-card"><h2>Rooms, requests &amp; payments</h2><div class="portal-table-wrap"><table class="portal-table">
                <thead><tr><th>Room</th><th>Request</th><th>Due date</th><th>Payment</th><th>Owner</th></tr></thead>
                <tbody>${rows.map((request) => {
                    const payment = request.payment;
                    const pending = request.status === "pending";
                    const isPaid = payment && payment.status === "paid";
                    const amountDue = request.kind === "Reservation" ? 500 : request.monthly_price;
                    const paymentLabel = pending ? "Due after approval" : isPaid ? "Paid" : payment ? "Unpaid" : "No payment due";
                    return `<tr>
                        <td><strong>${escape(request.room_name)}</strong><small>${escape(request.kind)}</small></td>
                        <td><span class="status-pill status-${escape(request.status)}">${escape(request.status)}</span></td>
                        <td>${payment ? date(payment.dueDate) : date(request.check_in)}<small>${request.kind === "Reservation" ? "Reservation fee" : "Monthly rent"}</small></td>
                        <td><strong>${paymentLabel}</strong><small>${payment ? amount(payment.amount) : amount(amountDue)}</small></td>
                        <td>${escape(request.owner_name)}<small><a class="portal-text-link" href="chat.html?conversation=${encodeURIComponent(request.conversation_id)}">Open chat</a></small></td>
                    </tr>`;
                }).join("")}</tbody>
            </table></div></section>`
            : `<div class="portal-card portal-empty"><h2>No rental activity yet</h2><p>Your approved room requests, reservations, due dates, and payment records will appear here.</p><a class="portal-button" href="findlodging.html">Browse available rooms</a></div>`;
    }

    function renderOwnerRequests(data) {
        const pendingRentals = data.rentalRequests.filter((request) => request.status === "pending");
        const activeRentals = data.rentalRequests.filter((request) => request.status === "approved");
        const pendingReservations = data.reservations.filter((reservation) => reservation.status === "pending");
        const activeReservations = data.reservations.filter((reservation) => ["approved", "reserved"].includes(reservation.status));

        return `<section class="portal-card"><h2>Rental requests</h2>
            ${pendingRentals.length ? `<div class="portal-table-wrap"><table class="portal-table"><thead><tr><th>Room</th><th>Student</th><th>Dates</th><th></th></tr></thead><tbody>
                ${pendingRentals.map((request) => `<tr><td><strong>${escape(request.room_name)}</strong></td>
                    <td>${escape(request.student_name)}<small>${escape(request.student_email)} · ${escape(request.contact_phone)}</small></td>
                    <td>${date(request.check_in)} – ${date(request.check_out)}</td>
                    <td><button class="portal-button" data-action="rental-decision" data-decision="approve" data-id="${escape(request.id)}">Approve</button>
                    <button class="portal-button portal-button-secondary" data-action="rental-decision" data-decision="reject" data-id="${escape(request.id)}">Decline</button>
                    <a class="portal-text-link" href="chat.html?conversation=${encodeURIComponent(request.conversation_id)}">Chat</a></td></tr>`).join("")}
            </tbody></table></div>` : `<p class="portal-muted">No rental requests waiting for review.</p>`}
        </section>
        <section class="portal-card"><h2>Rented rooms &amp; monthly payments</h2>
            ${activeRentals.length ? `<div class="portal-table-wrap"><table class="portal-table"><thead><tr><th>Room</th><th>Tenant</th><th>Due date</th><th>Payment</th><th></th></tr></thead><tbody>
                ${activeRentals.map((request) => {
                    const payment = latestPayment(data.payments, request.id, null);
                    return `<tr><td><strong>${escape(request.room_name)}</strong><small>${amount(request.monthly_price)} / month</small></td>
                        <td>${escape(request.student_name)}<small>${escape(request.student_email)}</small></td>
                        <td>${payment ? date(payment.dueDate) : "Not set"}</td>
                        <td><span class="status-pill ${payment && payment.status === "paid" ? "status-paid" : "status-unpaid"}">${payment ? payment.status : "No payment due"}</span>
                            ${payment && payment.status === "due" ? `<button class="portal-button" data-action="confirm-payment" data-id="${escape(payment.id)}">Confirm payment</button>` : ""}</td>
                        <td><a class="portal-text-link" href="chat.html?conversation=${encodeURIComponent(request.conversation_id)}">Chat with tenant</a></td></tr>`;
                }).join("")}
            </tbody></table></div>` : `<p class="portal-muted">Approved rentals will appear here with tenant payment status.</p>`}
        </section>
        <section class="portal-card"><h2>Reservations &amp; ₱500 fees</h2>
            ${pendingReservations.length ? `<div class="portal-table-wrap"><table class="portal-table"><thead><tr><th>Room</th><th>Student</th><th>Dates</th><th></th></tr></thead><tbody>
                ${pendingReservations.map((reservation) => `<tr><td><strong>${escape(reservation.room_name)}</strong></td>
                    <td>${escape(reservation.student_name)}<small>${escape(reservation.student_email)} · ${escape(reservation.contact_phone)}</small></td>
                    <td>${date(reservation.check_in)} – ${date(reservation.check_out)}</td>
                    <td><button class="portal-button" data-action="reservation-decision" data-decision="approve" data-id="${escape(reservation.id)}">Approve</button>
                    <button class="portal-button portal-button-secondary" data-action="reservation-decision" data-decision="reject" data-id="${escape(reservation.id)}">Decline</button>
                    <a class="portal-text-link" href="chat.html?conversation=${encodeURIComponent(reservation.conversation_id)}">Chat</a></td></tr>`).join("")}
            </tbody></table></div>` : `<p class="portal-muted">No reservation requests waiting for review.</p>`}
            ${activeReservations.length ? `<div class="portal-table-wrap"><table class="portal-table"><thead><tr><th>Room</th><th>Student</th><th>Reservation fee</th><th></th></tr></thead><tbody>
                ${activeReservations.map((reservation) => {
                    const payment = latestPayment(data.payments, null, reservation.id);
                    return `<tr><td><strong>${escape(reservation.room_name)}</strong></td>
                        <td>${escape(reservation.student_name)}<small>${escape(reservation.student_email)}</small></td>
                        <td><span class="status-pill ${payment && payment.status === "paid" ? "status-paid" : "status-unpaid"}">${payment ? payment.status : "Awaiting approval"}</span>
                            ${payment && payment.status === "due" ? `<button class="portal-button" data-action="confirm-payment" data-id="${escape(payment.id)}">Confirm ₱500 payment</button>` : ""}</td>
                        <td><a class="portal-text-link" href="chat.html?conversation=${encodeURIComponent(reservation.conversation_id)}">Chat with student</a></td></tr>`;
                }).join("")}
            </tbody></table></div>` : ""}
        </section>`;
    }

    async function renderOwner() {
        const data = await RentMeAPI.request("/api/owner/dashboard");
        root.innerHTML = renderOwnerRequests(data);
    }

    async function renderForum() {
        const { reviews } = await RentMeAPI.request("/api/reviews");
        const { user } = await RentMeAPI.request("/api/auth/me");
        forumUser = user;
        root.innerHTML = `<section class="portal-card"><h2>Write a review</h2>
            <form id="review-form" class="portal-form">
                <label for="review-rating">Rating</label><select id="review-rating" name="rating"><option value="5">★★★★★ — Excellent</option><option value="4">★★★★☆ — Good</option><option value="3">★★★☆☆ — Okay</option><option value="2">★★☆☆☆ — Poor</option><option value="1">★☆☆☆☆ — Very poor</option></select>
                <label for="review-text">Your review</label><textarea id="review-text" name="body" maxlength="800" required placeholder="Share your experience using RENTME…"></textarea>
                <button class="portal-button" type="submit">${user ? "Post review" : "Log in to review"}</button>
            </form>
        </section>
        <section class="portal-review-list" aria-label="Website reviews">${reviews.length ? reviews.map((review) => `<article class="portal-card">
            <div class="review-heading"><strong>${escape(review.name)}</strong><span class="review-stars" aria-label="${Number(review.rating)} out of 5 stars">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</span><small>${date(review.created_at.slice(0, 10))}</small></div>
            <p>${escape(review.body)}</p>${user && user.id === review.author_id ? `<button class="portal-button portal-button-secondary" type="button" data-action="delete-review" data-id="${escape(review.id)}">Delete review</button>` : ""}
        </article>`).join("") : `<p class="portal-muted">No reviews yet. Be the first to share feedback.</p>`}</section>`;
    }

    async function renderChat(preserveInput) {
        const params = new URLSearchParams(window.location.search);
        const roomId = params.get("roomId");
        if (roomId && !selectedConversation) {
            const result = await RentMeAPI.request("/api/conversations", { method: "POST", body: { roomId } });
            selectedConversation = result.conversationId;
            window.history.replaceState(null, "", `chat.html?conversation=${encodeURIComponent(selectedConversation)}`);
        }

        const [{ conversations }, { user }] = await Promise.all([
            RentMeAPI.request("/api/conversations"),
            RentMeAPI.request("/api/auth/me")
        ]);
        if (!selectedConversation && conversations.length) selectedConversation = conversations[0].id;
        const active = selectedConversation
            ? await RentMeAPI.request(`/api/conversations/${encodeURIComponent(selectedConversation)}/messages`)
            : null;
        const messageMarkup = active
            ? active.messages.map((message) => `<p class="chat-message${message.sender_id === user.id ? " is-mine" : ""}">
                <span>${escape(message.body)}</span><small>${escape(message.sender_name)} · ${date(message.created_at.slice(0, 10))} ${new Date(message.created_at).toLocaleTimeString()}</small></p>`).join("")
            : "";
        const composeValue = preserveInput ? (root.querySelector("#chat-message") || {}).value || "" : "";

        root.innerHTML = `<div class="portal-chat">
            <aside class="portal-card portal-conversations"><h2>Conversations</h2>
                ${conversations.length ? conversations.map((conversation) => `<a class="conversation-link${conversation.id === selectedConversation ? " is-active" : ""}" href="chat.html?conversation=${encodeURIComponent(conversation.id)}">
                    <strong>${escape(conversation.other_name)}</strong><span>${escape(conversation.room_name)}</span></a>`).join("")
                    : `<p class="portal-muted">No conversations yet. Send a rental request or open an available room's details to start.</p>`}
            </aside>
            <section class="portal-card portal-messages">
                ${active ? `<header><h2>${escape(active.conversation.otherName)}</h2><p>${escape(active.conversation.roomName)}</p></header>
                    <div class="message-list" id="message-list">${messageMarkup || `<p class="portal-muted">Your conversation is ready. Send a message.</p>`}</div>
                    <form class="chat-compose" id="chat-compose" data-id="${escape(active.conversation.id)}">
                        <label for="chat-message">Message</label><textarea id="chat-message" name="message" maxlength="1000" required placeholder="Write a message…">${escape(composeValue)}</textarea>
                        <button class="portal-button" type="submit">Send message</button>
                    </form>`
                    : `<div class="portal-empty"><h2>No conversation selected</h2><p>Submit a rental request or start from an available room's details.</p><a class="portal-button" href="findlodging.html">Find lodging</a></div>`}
            </section>
        </div>`;
        const messageList = document.querySelector("#message-list");
        if (messageList) messageList.scrollTop = messageList.scrollHeight;
    }

    root.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-action]");
        if (!button) return;
        const { action, id, decision } = button.dataset;
        button.disabled = true;
        try {
            if (action === "delete-review") {
                await RentMeAPI.request(`/api/reviews/${encodeURIComponent(id)}`, { method: "DELETE" });
                await renderForum();
            } else if (action === "rental-decision") {
                await RentMeAPI.request(`/api/owner/rental-requests/${encodeURIComponent(id)}/decision`, { method: "POST", body: { decision } });
                await renderOwner();
            } else if (action === "reservation-decision") {
                await RentMeAPI.request(`/api/owner/reservations/${encodeURIComponent(id)}/decision`, { method: "POST", body: { decision } });
                await renderOwner();
            } else if (action === "confirm-payment") {
                await RentMeAPI.request(`/api/owner/payments/${encodeURIComponent(id)}/confirm`, { method: "POST" });
                await renderOwner();
            }
        } catch (error) {
            showError(error);
            button.disabled = false;
        }
    });

    root.addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.target;
        try {
            if (form.matches(".portal-room-editor")) {
                const data = new FormData(form);
                await RentMeAPI.request(`/api/owner/rooms/${encodeURIComponent(form.dataset.roomId)}`, {
                    method: "PATCH",
                    body: {
                        name: data.get("name"),
                        description: data.get("description"),
                        location: data.get("location"),
                        monthlyPrice: Number(data.get("monthlyPrice"))
                    }
                });
                await renderOwner();
            } else if (form.id === "review-form") {
                if (!forumUser) {
                    window.location.href = "login.html";
                    return;
                }
                await RentMeAPI.request("/api/reviews", {
                    method: "POST",
                    body: { rating: Number(form.elements.rating.value), body: form.elements.body.value.trim() }
                });
                await renderForum();
            } else if (form.id === "chat-compose") {
                const body = form.elements.message.value.trim();
                if (!body) return;
                await RentMeAPI.request(`/api/conversations/${encodeURIComponent(form.dataset.id)}/messages`, {
                    method: "POST",
                    body: { body }
                });
                await renderChat(false);
            }
        } catch (error) {
            showError(error);
        }
    });

    async function loadPage() {
        if (page === "profile") await renderProfile();
        if (page === "owner") await renderOwner();
        if (page === "forum") await renderForum();
        if (page === "chat") await renderChat(false);
    }

    loadPage().catch(showError);
    if (page === "chat") {
        chatTimer = window.setInterval(() => renderChat(true).catch(showError), 5000);
        window.addEventListener("beforeunload", () => window.clearInterval(chatTimer), { once: true });
    }
}());
