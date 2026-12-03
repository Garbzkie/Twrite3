(function () {
    const stateKey = "rentmePrototypeData";
    const legacyKeys = {
        requests: "rentmeRequests",
        chats: "rentmeChats",
        reviews: "rentmeReviews",
        listingRequests: "rentmeListingRequests",
        approvedListings: "rentmeApprovedListings"
    };

    function id() {
        return window.crypto && typeof window.crypto.randomUUID === "function"
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    function now() {
        return new Date().toISOString();
    }

    function builtInRooms() {
        return [
            ["student-dormitory", "Bunk Bed Student Room", "Shared bunk bed room with a study space", "Shared room", 2500, "Near UCLM", "roomm1.jpg"],
            ["cozy-room", "Attic-Style Wood-Floor Room", "Bright empty bedroom with an attic ceiling and wood floors", "Room", 3000, "Mandaue City", "cozy-room.jpeg"],
            ["affordable-stay", "Sunlit Hardwood Room", "Empty room with hardwood floors and large windows", "Room", 3200, "Maguikay", "affordable-stay.png"],
            ["campus-view-room", "Red-Curtain Bedroom", "Furnished room with large windows and beds", "Room", 2800, "Near UCLM", "roomm2.jpg"],
            ["green-haven-dorm", "Garden-View Room", "Bright room with a window overlooking greenery", "Shared room", 2200, "Mandaue City", "student-dormitory.png"],
            ["maguikay-studio", "Single-Bed Study Room", "Private room with a single bed, desk, and ceiling fan", "Unit / apartment", 5200, "Maguikay", "roomm4.jpeg"],
            ["scholars-space", "Yellow-Curtain Bunk Room", "Bunk bed room with yellow curtains", "Shared room", 3500, "Near UCLM", "roomm3.jpe"],
            ["quiet-corner", "Quiet Corner", "Quiet private room with natural daylight", "Room", 4200, "Mandaue City", "homepage-room.webp"],
            ["budget-bunks", "Affordable Bunk Bed Room", "Affordable shared bunk bed room", "Shared room", 1800, "Maguikay", "roomm1.jpg"]
        ].map(([roomId, name, description, propertyType, price, location, image]) => ({
            id: roomId,
            owner_id: "demo-owner",
            name,
            description,
            property_type: propertyType,
            monthly_price: price,
            location,
            image_path: image,
            status: "available",
            created_at: now(),
            updated_at: now()
        }));
    }

    function readLegacy(key) {
        const saved = localStorage.getItem(legacyKeys[key]);
        if (!saved) return [];
        const value = JSON.parse(saved);
        if (!Array.isArray(value)) throw new Error(`Saved RENTME ${key} data is invalid.`);
        return value;
    }

    function emptyState() {
        const oldRequests = readLegacy("requests");
        const oldListings = readLegacy("listingRequests");
        const oldApproved = readLegacy("approvedListings");
        const oldReviews = readLegacy("reviews");
        const reservations = oldRequests
            .filter((item) => item.kind === "reservation" || item.type === "reservation" || item.reservation)
            .map((item) => ({
                id: item.id || id(),
                student_id: item.student_id || item.studentId || item.userId || "",
                owner_id: item.owner_id || item.ownerId || "demo-owner",
                room_id: item.room_id || item.roomId || item.listingId || "",
                conversation_id: item.conversation_id || item.conversationId || "",
                check_in: item.check_in || item.checkIn || "",
                check_out: item.check_out || item.checkOut || "",
                contact_phone: item.contact_phone || item.phone || "",
                fee_cents: 50000,
                status: item.status || "pending",
                created_at: item.created_at || item.createdAt || now()
            }));
        const rentalRequests = oldRequests
            .filter((item) => !(item.kind === "reservation" || item.type === "reservation" || item.reservation))
            .map((item) => ({
                id: item.id || id(),
                student_id: item.student_id || item.studentId || item.userId || "",
                owner_id: item.owner_id || item.ownerId || "demo-owner",
                room_id: item.room_id || item.roomId || item.listingId || "",
                conversation_id: item.conversation_id || item.conversationId || "",
                check_in: item.check_in || item.checkIn || "",
                check_out: item.check_out || item.checkOut || "",
                contact_phone: item.contact_phone || item.phone || "",
                status: item.status || "pending",
                created_at: item.created_at || item.createdAt || now()
            }));

        return {
            users: [],
            rooms: [...builtInRooms(), ...oldApproved.map((room) => ({
                id: room.id || room.listingId || id(),
                owner_id: room.owner_id || room.ownerId || "demo-owner",
                name: room.name || room.title || "Student room",
                description: room.description || room.details || "",
                property_type: room.property_type || room.propertyType || "Room",
                monthly_price: Number(room.monthly_price || room.monthlyPrice || room.price || 1),
                location: room.location || "",
                image_path: room.image_path || room.imageUrl || room.image || "student-dormitory.png",
                status: room.status || "available",
                created_at: room.created_at || room.createdAt || now(),
                updated_at: now()
            })).filter((room) => !builtInRooms().some((builtIn) => builtIn.id === room.id))],
            adminRequests: oldListings.map((request) => ({
                id: request.id || id(),
                owner_id: request.owner_id || request.ownerId || "demo-owner",
                name: request.name || request.title || "New room",
                description: request.description || request.details || "",
                property_type: request.property_type || request.propertyType || "Room",
                monthly_price: Number(request.monthly_price || request.monthlyPrice || request.price || 1),
                location: request.location || "",
                image_path: request.image_path || request.imageUrl || request.image || "student-dormitory.png",
                status: request.status || "pending",
                created_at: request.created_at || request.createdAt || now()
            })),
            rentalRequests,
            reservations,
            payments: [],
            conversations: [],
            messages: [],
            reviews: oldReviews.map((review) => ({
                id: review.id || id(),
                author_id: review.author_id || review.authorId || review.userId || "",
                rating: Number(review.rating || 5),
                body: review.body || review.text || "",
                created_at: review.created_at || review.createdAt || now(),
                name: review.name || review.userName || "RENTME user"
            }))
        };
    }

    function readState() {
        const saved = localStorage.getItem(stateKey);
        if (!saved) return emptyState();
        const state = JSON.parse(saved);
        for (const key of ["users", "rooms", "adminRequests", "rentalRequests", "reservations", "payments", "conversations", "messages", "reviews"]) {
            if (!Array.isArray(state[key])) throw new Error(`Saved RENTME ${key} data is invalid.`);
        }
        return state;
    }

    function saveState(state) {
        try {
            localStorage.setItem(stateKey, JSON.stringify(state));
        } catch (_error) {
            throw new Error("This browser's storage is full. Remove large room images or clear old RENTME prototype data.");
        }
    }

    function escape(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }

    function publicUser(user) {
        return {
            id: user.id,
            name: user.full_name || user.name || "RENTME user",
            email: user.email || "",
            phone: user.phone || "",
            role: user.role
        };
    }

    function currentUser(state) {
        const saved = localStorage.getItem("rentmeUser") || sessionStorage.getItem("rentmeUser");
        if (!saved) return null;
        const user = JSON.parse(saved);
        const savedRole = user.role || localStorage.getItem("rentmeRole") || sessionStorage.getItem("rentmeRole");
        const role = savedRole === "landlord" ? "owner" : savedRole;
        let account = state.users.find((item) => item.id === (user.id || user.userId));
        if (!account && user.email) {
            account = state.users.find((item) => item.email.toLowerCase() === user.email.toLowerCase() && item.role === role);
        }
        if (!account && role) {
            account = {
                id: user.id || user.userId || id(),
                full_name: user.name || user.full_name || "RENTME user",
                email: user.email || "",
                phone: user.phone || "",
                role,
                is_active: true,
                created_at: now()
            };
            state.users.push(account);
            saveState(state);
        }
        if (account && account.is_active === false) {
            localStorage.removeItem("rentmeUser");
            localStorage.removeItem("rentmeRole");
            sessionStorage.removeItem("rentmeUser");
            sessionStorage.removeItem("rentmeRole");
            return null;
        }
        const normalized = publicUser(account || { ...user, role });
        setCurrentUser(normalized);
        return normalized;
    }

    function setCurrentUser(user) {
        localStorage.setItem("rentmeUser", JSON.stringify(user));
        localStorage.setItem("rentmeRole", user.role);
        sessionStorage.removeItem("rentmeUser");
        sessionStorage.removeItem("rentmeRole");
    }

    function requireUser(state, roles) {
        const user = currentUser(state);
        if (!user) throw new Error("Please log in to continue.");
        if (roles && !roles.includes(user.role)) throw new Error("You do not have permission to perform this action.");
        return user;
    }

    function requiredText(value, label, maximum) {
        if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
            throw new Error(`${label} must be between 1 and ${maximum} characters.`);
        }
        return value.trim();
    }

    function validDate(value) {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const parsed = new Date(`${value}T00:00:00.000Z`);
        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }

    function bodyValue(body, key) {
        return typeof FormData !== "undefined" && body instanceof FormData ? body.get(key) : body && body[key];
    }

    function fileAsDataUrl(file) {
        if (!file || typeof file === "string") return Promise.resolve(file || "student-dormitory.png");
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return Promise.reject(new Error("Choose a JPG, PNG, or WebP room image."));
        if (file.size > 1024 * 1024) return Promise.reject(new Error("For this browser-only prototype, room images must be 1 MB or smaller."));
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("The selected room image could not be read."));
            reader.readAsDataURL(file);
        });
    }

    function ownerFor(state, ownerId) {
        return state.users.find((user) => user.id === ownerId) || {
            id: ownerId,
            full_name: "Property Owner",
            email: "owner@rentme.local",
            role: "owner",
            is_active: true,
            created_at: now()
        };
    }

    function studentFor(state, studentId) {
        return state.users.find((user) => user.id === studentId) || {
            id: studentId,
            full_name: "RENTME Student",
            email: "",
            role: "student",
            is_active: true
        };
    }

    function cardRoom(card) {
        const listingId = card.dataset.listingId;
        if (!listingId) return null;
        const existing = card.closest("body") && readState().rooms.find((room) => room.id === listingId);
        if (existing) return existing;
        const price = Number(card.dataset.price || 0);
        const locationLabel = card.querySelector(".listing-location");
        const location = locationLabel ? locationLabel.textContent.replace(/[⌖]/g, "").trim() : card.dataset.location || "";
        const image = card.querySelector("img");
        const title = card.querySelector("h2");
        return {
            id: listingId,
            owner_id: card.dataset.ownerId || "demo-owner",
            name: title ? title.textContent.trim() : "Student room",
            description: card.dataset.description || "A student-friendly place to stay.",
            property_type: card.dataset.type === "unit" ? "Unit / apartment" : card.dataset.type === "shared" ? "Shared room" : "Room",
            monthly_price: price,
            location,
            image_path: image ? image.getAttribute("src") : "student-dormitory.png",
            status: "available",
            created_at: now(),
            updated_at: now()
        };
    }

    function findRoom(state, roomId) {
        const saved = state.rooms.find((room) => room.id === roomId);
        if (saved) return saved;
        if (typeof document !== "undefined") {
            for (const card of document.querySelectorAll(".lodging-card")) {
                if (card.dataset.listingId === roomId) return cardRoom(card);
            }
        }
        return null;
    }

    function roomView(state, room) {
        const owner = ownerFor(state, room.owner_id);
        return {
            id: room.id,
            name: room.name,
            description: room.description,
            propertyType: room.property_type,
            monthlyPrice: room.monthly_price,
            location: room.location,
            imageUrl: room.image_path,
            status: room.status,
            ownerId: room.owner_id,
            ownerName: owner.full_name || owner.name || "Property Owner"
        };
    }

    function readStaticRooms(state) {
        if (typeof document === "undefined") return;
        let changed = false;
        for (const card of document.querySelectorAll(".lodging-card")) {
            const room = cardRoom(card);
            if (!room || state.rooms.some((saved) => saved.id === room.id)) continue;
            state.rooms.push(room);
            changed = true;
        }
        if (changed) saveState(state);
    }

    function roomById(state, idValue) {
        const room = findRoom(state, idValue);
        if (!room) throw new Error("Room not found.");
        return room;
    }

    function conversationFor(state, room, studentId) {
        let conversation = state.conversations.find((item) => item.room_id === room.id && item.student_id === studentId);
        if (!conversation) {
            conversation = {
                id: id(),
                room_id: room.id,
                student_id: studentId,
                owner_id: room.owner_id,
                created_at: now(),
                updated_at: now()
            };
            state.conversations.push(conversation);
        }
        return conversation;
    }

    function addMessage(state, conversation, senderId, body) {
        const message = {
            id: id(),
            conversation_id: conversation.id,
            sender_id: senderId,
            body,
            created_at: now()
        };
        state.messages.push(message);
        conversation.updated_at = message.created_at;
        return message;
    }

    function paymentView(state, payment) {
        const room = roomById(state, payment.room_id);
        const student = studentFor(state, payment.student_id);
        return {
            id: payment.id,
            roomId: payment.room_id,
            roomName: room.name,
            studentId: payment.student_id,
            studentName: student.full_name || student.name,
            studentEmail: student.email || "",
            ownerId: payment.owner_id,
            amount: payment.amount_cents / 100,
            kind: payment.kind,
            dueDate: payment.due_date,
            status: payment.status,
            paidAt: payment.paid_at || null,
            requestId: payment.rental_request_id || null,
            reservationId: payment.reservation_id || null
        };
    }

    function dateAfterMonth(value) {
        const date = new Date(`${value}T00:00:00Z`);
        const day = date.getUTCDate();
        date.setUTCDate(1);
        date.setUTCMonth(date.getUTCMonth() + 1);
        const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
        date.setUTCDate(Math.min(day, lastDay));
        return date.toISOString().slice(0, 10);
    }

    function requestRow(state, request) {
        const room = roomById(state, request.room_id);
        const student = studentFor(state, request.student_id);
        const owner = ownerFor(state, request.owner_id);
        return {
            ...request,
            room_name: room.name,
            monthly_price: room.monthly_price,
            student_name: student.full_name || student.name,
            student_email: student.email || "",
            owner_name: owner.full_name || owner.name,
            owner_email: owner.email || ""
        };
    }

    function reviewRow(state, review) {
        const author = state.users.find((user) => user.id === review.author_id);
        return {
            id: review.id,
            rating: review.rating,
            body: review.body,
            created_at: review.created_at,
            name: review.name || author && (author.full_name || author.name) || "RENTME user",
            author_id: review.author_id
        };
    }

    function makePayment(state, request, kind) {
        const room = roomById(state, request.room_id);
        const payment = {
            id: id(),
            student_id: request.student_id,
            owner_id: request.owner_id,
            room_id: request.room_id,
            rental_request_id: kind === "rent" ? request.id : null,
            reservation_id: kind === "reservation" ? request.id : null,
            amount_cents: kind === "reservation" ? 50000 : room.monthly_price * 100,
            kind,
            due_date: kind === "reservation" ? now().slice(0, 10) : request.check_in,
            status: "due",
            paid_at: null,
            created_at: now()
        };
        state.payments.push(payment);
        return payment;
    }

    function seedStaticRooms(state) {
        readStaticRooms(state);
        const staticOwnerExists = state.rooms.some((room) => room.owner_id === "demo-owner");
        if (staticOwnerExists && !state.users.some((user) => user.id === "demo-owner")) {
            state.users.push({
                id: "demo-owner",
                full_name: "Property Owner",
                email: "owner@rentme.local",
                phone: "",
                role: "owner",
                is_active: true,
                created_at: now()
            });
            saveState(state);
        }
    }

    async function request(url, options) {
        const settings = options || {};
        const method = (settings.method || "GET").toUpperCase();
        const requestPath = new URL(url, window.location.href).pathname.replace(/^\/[A-Za-z]:/, "");
        const route = requestPath.replace(/^\/api(?=\/|$)/, "");
        const body = settings.body || {};
        const state = readState();

        if (route === "/auth/me" && method === "GET") return { user: currentUser(state) };

        if (route === "/auth/register" && method === "POST") {
            const name = requiredText(bodyValue(body, "name"), "Name", 100);
            const email = requiredText(bodyValue(body, "email"), "Email", 254).toLowerCase();
            const role = bodyValue(body, "role");
            if (!["student", "owner"].includes(role)) throw new Error("Choose Student or Owner to register.");
            if (state.users.some((user) => user.email.toLowerCase() === email)) throw new Error("An account with this email already exists.");
            const user = {
                id: id(),
                full_name: name,
                email,
                phone: String(bodyValue(body, "phone") || "").trim().slice(0, 30),
                role,
                is_active: true,
                created_at: now()
            };
            state.users.push(user);
            saveState(state);
            setCurrentUser(publicUser(user));
            return { user: publicUser(user) };
        }

        if (route === "/auth/login" && method === "POST") {
            const email = String(bodyValue(body, "email") || "").trim().toLowerCase();
            const role = bodyValue(body, "role") === "landlord" ? "owner" : bodyValue(body, "role");
            if (!["student", "owner", "admin"].includes(role)) throw new Error("Choose a valid account type.");
            let user = state.users.find((account) => account.email.toLowerCase() === email && account.role === role);
            if (user && user.is_active === false) throw new Error("This account has been disabled.");
            if (!user && role === "owner") user = state.users.find((account) => account.id === "demo-owner");
            if (!user) {
                user = {
                    id: role === "owner" && !state.users.some((account) => account.role === "owner") ? "demo-owner" : id(),
                    full_name: role === "admin" ? "Admin" : (email.split("@")[0] || (role === "owner" ? "Property Owner" : "Student")),
                    email: email || `${role}@rentme.local`,
                    phone: "",
                    role,
                    is_active: true,
                    created_at: now()
                };
                state.users.push(user);
            }
            if (email) user.email = email;
            if (user.id === "demo-owner" && role === "owner") user.full_name = email.split("@")[0] || "Property Owner";
            saveState(state);
            setCurrentUser(publicUser(user));
            return { user: publicUser(user) };
        }

        if (route === "/auth/logout" && method === "POST") {
            localStorage.removeItem("rentmeUser");
            localStorage.removeItem("rentmeRole");
            sessionStorage.removeItem("rentmeUser");
            sessionStorage.removeItem("rentmeRole");
            return null;
        }

        if (route === "/rooms" && method === "GET") {
            seedStaticRooms(state);
            return { rooms: state.rooms.filter((room) => room.status === "available").map((room) => roomView(state, room)) };
        }

        if (route === "/student/dashboard" && method === "GET") {
            const user = requireUser(state, ["student"]);
            return {
                rentalRequests: state.rentalRequests.filter((item) => item.student_id === user.id)
                    .map((item) => ({ ...requestRow(state, item), owner_name: ownerFor(state, item.owner_id).full_name, owner_email: ownerFor(state, item.owner_id).email })),
                reservations: state.reservations.filter((item) => item.student_id === user.id)
                    .map((item) => ({ ...requestRow(state, item), fee_cents: 50000 })),
                payments: state.payments.filter((item) => item.student_id === user.id).map((item) => paymentView(state, item))
            };
        }

        if (route === "/owner/dashboard" && method === "GET") {
            const user = requireUser(state, ["owner"]);
            const rooms = state.rooms.filter((room) => room.owner_id === user.id);
            return {
                rooms,
                rentalRequests: state.rentalRequests.filter((item) => item.owner_id === user.id).map((item) => requestRow(state, item)),
                reservations: state.reservations.filter((item) => item.owner_id === user.id).map((item) => requestRow(state, item)),
                adminRequests: state.adminRequests.filter((item) => item.owner_id === user.id),
                payments: state.payments.filter((item) => item.owner_id === user.id).map((item) => paymentView(state, item))
            };
        }

        if (route === "/owner/admin-requests" && method === "POST") {
            const user = requireUser(state, ["owner"]);
            const file = bodyValue(body, "image");
            if (!file) throw new Error("Choose a room image to submit.");
            const imagePath = await fileAsDataUrl(file);
            const listing = {
                id: id(),
                owner_id: user.id,
                name: requiredText(bodyValue(body, "name"), "Room name", 80),
                description: requiredText(bodyValue(body, "description"), "Description", 1000),
                property_type: bodyValue(body, "propertyType"),
                monthly_price: Number(bodyValue(body, "monthlyPrice")),
                location: requiredText(bodyValue(body, "location"), "Location", 120),
                image_path: imagePath,
                status: "pending",
                created_at: now()
            };
            if (!["Room", "Unit / apartment"].includes(listing.property_type)) throw new Error("Choose a valid property type.");
            if (!Number.isSafeInteger(listing.monthly_price) || listing.monthly_price < 1) throw new Error("Monthly rent must be a positive whole number.");
            state.adminRequests.push(listing);
            saveState(state);
            return { id: listing.id, status: "pending" };
        }

        let match = route.match(/^\/owner\/rooms\/([^/]+)$/);
        if (match && method === "PATCH") {
            const user = requireUser(state, ["owner"]);
            const room = state.rooms.find((item) => item.id === decodeURIComponent(match[1]) && item.owner_id === user.id);
            if (!room) throw new Error("Room not found.");
            room.name = requiredText(body.name, "Room name", 80);
            room.description = requiredText(body.description, "Description", 1000);
            room.location = requiredText(body.location, "Location", 120);
            room.monthly_price = Number(body.monthlyPrice);
            if (!Number.isSafeInteger(room.monthly_price) || room.monthly_price < 1) throw new Error("Monthly rent must be a positive whole number.");
            room.updated_at = now();
            saveState(state);
            return { ok: true };
        }

        match = route.match(/^\/(rental-requests|reservations)$/);
        if (match && method === "POST") {
            const user = requireUser(state, ["student"]);
            seedStaticRooms(state);
            const kind = match[1] === "reservations" ? "reservation" : "rental";
            const roomId = body.roomId;
            const room = roomById(state, roomId);
            const checkIn = String(body.checkIn || "");
            const checkOut = String(body.checkOut || "");
            if (!validDate(checkIn) || !validDate(checkOut) || checkOut <= checkIn) {
                throw new Error("Enter valid move-in and move-out dates.");
            }
            if (room.status !== "available") throw new Error("This room is no longer available.");
            if (state.rentalRequests.some((item) => item.student_id === user.id && item.room_id === roomId && ["pending", "approved"].includes(item.status))
                || state.reservations.some((item) => item.student_id === user.id && item.room_id === roomId && ["pending", "approved", "reserved"].includes(item.status))) {
                throw new Error("You already have an active request for this room.");
            }
            const conversation = conversationFor(state, room, user.id);
            addMessage(state, conversation, user.id, kind === "reservation"
                ? `Hi, I requested a reservation for ${room.name}. Please let me know when the ₱500 reservation fee is due.`
                : `Hi, I requested to rent ${room.name}. Please let me know if you need more details.`);
            const record = {
                id: id(),
                student_id: user.id,
                owner_id: room.owner_id,
                room_id: room.id,
                conversation_id: conversation.id,
                check_in: checkIn,
                check_out: checkOut,
                contact_phone: String(body.phone || "").trim().slice(0, 30),
                status: "pending",
                created_at: now()
            };
            if (kind === "reservation") {
                record.fee_cents = 50000;
                state.reservations.push(record);
            } else {
                state.rentalRequests.push(record);
            }
            saveState(state);
            return { id: record.id, conversationId: conversation.id };
        }

        if (route === "/conversations" && method === "POST") {
            const user = requireUser(state, ["student"]);
            seedStaticRooms(state);
            const room = roomById(state, body.roomId);
            if (room.status !== "available") throw new Error("This room is no longer available.");
            const conversation = conversationFor(state, room, user.id);
            saveState(state);
            return { conversationId: conversation.id };
        }

        if (route === "/conversations" && method === "GET") {
            const user = requireUser(state, ["student", "owner"]);
            const conversations = state.conversations.filter((item) => item.student_id === user.id || item.owner_id === user.id)
                .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
                .map((item) => {
                    const room = roomById(state, item.room_id);
                    const other = studentFor(state, item.student_id === user.id ? item.owner_id : item.student_id);
                    return { id: item.id, room_id: item.room_id, updated_at: item.updated_at, room_name: room.name, other_name: other.full_name || other.name, other_email: other.email || "" };
                });
            return { conversations };
        }

        match = route.match(/^\/conversations\/([^/]+)\/messages$/);
        if (match && method === "GET") {
            const user = requireUser(state, ["student", "owner"]);
            const conversation = state.conversations.find((item) => item.id === decodeURIComponent(match[1])
                && (item.student_id === user.id || item.owner_id === user.id));
            if (!conversation) throw new Error("Conversation not found.");
            const room = roomById(state, conversation.room_id);
            const student = studentFor(state, conversation.student_id);
            const owner = ownerFor(state, conversation.owner_id);
            return {
                conversation: {
                    id: conversation.id,
                    roomId: room.id,
                    roomName: room.name,
                    studentId: student.id,
                    studentName: student.full_name || student.name,
                    ownerId: owner.id,
                    ownerName: owner.full_name || owner.name,
                    otherName: user.role === "student" ? owner.full_name || owner.name : student.full_name || student.name
                },
                messages: state.messages.filter((message) => message.conversation_id === conversation.id).map((message) => {
                    const sender = state.users.find((item) => item.id === message.sender_id);
                    return { ...message, sender_name: sender && (sender.full_name || sender.name) || "RENTME user", sender_role: sender && sender.role || "" };
                })
            };
        }

        match = route.match(/^\/conversations\/([^/]+)\/messages$/);
        if (match && method === "POST") {
            const user = requireUser(state, ["student", "owner"]);
            const conversation = state.conversations.find((item) => item.id === decodeURIComponent(match[1])
                && (item.student_id === user.id || item.owner_id === user.id));
            if (!conversation) throw new Error("Conversation not found.");
            const text = requiredText(body.body, "Message", 1000);
            const message = addMessage(state, conversation, user.id, text);
            saveState(state);
            return { message: { ...message, sender_name: user.name, sender_role: user.role } };
        }

        if (route === "/reviews" && method === "GET") {
            return { reviews: state.reviews.map((review) => reviewRow(state, review)).sort((a, b) => b.created_at.localeCompare(a.created_at)) };
        }

        if (route === "/reviews" && method === "POST") {
            const user = requireUser(state);
            const review = {
                id: id(),
                author_id: user.id,
                rating: Number(body.rating),
                body: requiredText(body.body, "Review", 800),
                created_at: now()
            };
            if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) throw new Error("Rating must be between 1 and 5.");
            state.reviews.push(review);
            saveState(state);
            return { review: { ...review, name: user.name } };
        }

        match = route.match(/^\/reviews\/([^/]+)$/);
        if (match && method === "DELETE") {
            const user = requireUser(state);
            const index = state.reviews.findIndex((review) => review.id === decodeURIComponent(match[1]) && review.author_id === user.id);
            if (index < 0) throw new Error("Review not found.");
            state.reviews.splice(index, 1);
            saveState(state);
            return null;
        }

        if (route === "/admin/dashboard" && method === "GET") {
            requireUser(state, ["admin"]);
            return {
                adminRequests: state.adminRequests.filter((item) => item.status === "pending").map((item) => ({ ...item, owner_name: ownerFor(state, item.owner_id).full_name, owner_email: ownerFor(state, item.owner_id).email })),
                rentalRequests: state.rentalRequests.map((item) => requestRow(state, item)),
                reservations: state.reservations.map((item) => requestRow(state, item)),
                payments: state.payments.map((item) => paymentView(state, item)),
                users: state.users.map((user) => ({ id: user.id, name: user.full_name || user.name, email: user.email || "", role: user.role, is_active: user.is_active === false ? 0 : 1, created_at: user.created_at || now() })),
                reviews: state.reviews.map((review) => reviewRow(state, review)).slice(0, 50)
            };
        }

        match = route.match(/^\/admin\/admin-requests\/([^/]+)\/decision$/);
        if (match && method === "POST") {
            const user = requireUser(state, ["admin"]);
            const listing = state.adminRequests.find((item) => item.id === decodeURIComponent(match[1]) && item.status === "pending");
            if (!listing) throw new Error("This room request is no longer pending.");
            if (!["approve", "decline"].includes(body.decision)) throw new Error("Choose approve or decline.");
            listing.status = body.decision === "approve" ? "approved" : "declined";
            listing.reviewed_by = user.id;
            listing.reviewed_at = now();
            if (body.decision === "approve") {
                const room = {
                    id: id(),
                    owner_id: listing.owner_id,
                    name: listing.name,
                    description: listing.description,
                    property_type: listing.property_type,
                    monthly_price: listing.monthly_price,
                    location: listing.location,
                    image_path: listing.image_path,
                    status: "available",
                    created_at: now(),
                    updated_at: now()
                };
                state.rooms.push(room);
                listing.room_id = room.id;
            }
            saveState(state);
            return { ok: true };
        }

        match = route.match(/^\/admin\/users\/([^/]+)\/status$/);
        if (match && method === "PATCH") {
            const current = requireUser(state, ["admin"]);
            const account = state.users.find((item) => item.id === decodeURIComponent(match[1]));
            if (!account) throw new Error("Account not found.");
            if (account.id === current.id) throw new Error("You cannot disable your own admin account.");
            if (typeof body.active !== "boolean") throw new Error("Choose an account status.");
            account.is_active = body.active;
            saveState(state);
            return { ok: true };
        }

        match = route.match(/^\/admin\/reviews\/([^/]+)$/);
        if (match && method === "DELETE") {
            requireUser(state, ["admin"]);
            const index = state.reviews.findIndex((review) => review.id === decodeURIComponent(match[1]));
            if (index < 0) throw new Error("Review not found.");
            state.reviews.splice(index, 1);
            saveState(state);
            return null;
        }

        match = route.match(/^\/owner\/(rental-requests|reservations)\/([^/]+)\/decision$/);
        if (match && method === "POST") {
            const user = requireUser(state, ["owner"]);
            const collection = match[1] === "reservations" ? state.reservations : state.rentalRequests;
            const record = collection.find((item) => item.id === decodeURIComponent(match[2]) && item.owner_id === user.id);
            if (!record || record.status !== "pending") throw new Error("This request is no longer pending.");
            if (!["approve", "reject"].includes(body.decision)) throw new Error("Choose approve or reject.");
            if (body.decision === "reject") {
                record.status = "rejected";
            } else {
                const room = roomById(state, record.room_id);
                if (room.status !== "available") throw new Error("This room is no longer available.");
                room.status = match[1] === "reservations" ? "reserved" : "occupied";
                room.updated_at = now();
                record.status = "approved";
                makePayment(state, record, match[1] === "reservations" ? "reservation" : "rent");
            }
            saveState(state);
            return { ok: true };
        }

        match = route.match(/^\/owner\/payments\/([^/]+)\/confirm$/);
        if (match && method === "POST") {
            const user = requireUser(state, ["owner"]);
            const payment = state.payments.find((item) => item.id === decodeURIComponent(match[1]) && item.owner_id === user.id);
            if (!payment) throw new Error("Payment not found.");
            if (payment.status === "paid") throw new Error("This payment is already confirmed.");
            payment.status = "paid";
            payment.paid_at = now();
            payment.confirmed_by = user.id;
            if (payment.kind === "rent") {
                state.payments.push({
                    ...payment,
                    id: id(),
                    amount_cents: payment.amount_cents,
                    due_date: dateAfterMonth(payment.due_date),
                    status: "due",
                    paid_at: null,
                    created_at: now()
                });
            } else {
                const reservation = state.reservations.find((item) => item.id === payment.reservation_id);
                if (reservation && reservation.status === "approved") reservation.status = "reserved";
            }
            saveState(state);
            return { ok: true };
        }

        throw new Error("This action is not available in the local RENTME prototype.");
    }

    window.RentMeData = {
        read: (key) => readLegacy(key),
        write: (key, value) => {
            if (!Array.isArray(value)) throw new Error("RENTME browser data must be an array.");
            localStorage.setItem(legacyKeys[key], JSON.stringify(value));
        },
        user: () => currentUser(readState()),
        escape,
        id
    };
    window.RentMeAPI = { request };
}());
