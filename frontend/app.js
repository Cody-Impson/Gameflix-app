window.history.replaceState({}, "", window.location.pathname);
const API_URL = "http://localhost:8080/api";

const gameImages = {
    "Halo Infinite": 1240440,
    "Cyberpunk 2077": 1091500,
    "Red Dead Redemption 2": 1174180,
    "Elden Ring": 1245620,
    "Forza Horizon 5": 1551360,
    "Hades": 1145360,
    "Baldur's Gate 3": 1086940,
    "The Witcher 3": 292030,
    "Doom Eternal": 782330,
    "No Man's Sky": 275850
};

let token = sessionStorage.getItem("gameflixToken");
let games = [];
let messageTimer;

const $ = id => document.getElementById(id);

// Navigation

function showSection(sectionId) {
    document.querySelectorAll("main > section")
        .forEach(section => {
            section.hidden = section.id !== sectionId;
        });

    window.scrollTo(0, 0);
}

function showMessage(message, error = false) {
    const box = $("message");

    clearTimeout(messageTimer);

    box.textContent = message;
    box.classList.toggle("error", error);
    box.hidden = false;

    messageTimer = setTimeout(() => {
        box.hidden = true;
    }, 5000);
}

// Backend API connection

async function apiRequest(path, method = "GET", body = null) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (token) {
        headers["Authorization"] = "Bearer " + token;
    }

    const options = { method, headers };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    let response;

    try {
        response = await fetch(API_URL + path, options);
    } catch (error) {
        throw new Error(
            "Cannot connect to the GameFlix backend."
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401 &&
            !path.startsWith("/auth/")) {
            token = null;
            sessionStorage.removeItem("gameflixToken");
            updateNavigation();
            showSection("loginSection");

            throw new Error("Please sign in again.");
        }

        throw new Error(
            data.message || "Request failed: " + response.status
        );
    }

    return data;
}

// Authentication

function updateNavigation() {
    $("loginBtn").hidden = !!token;
    $("logoutBtn").hidden = !token;
    $("joinBtn").hidden = !!token;
}

function requireLogin() {
    if (!token) {
        showSection("loginSection");
        showMessage("Please sign in first.", true);
        return false;
    }

    return true;
}

// Registration

$("registerForm").addEventListener("submit", async event => {
    event.preventDefault();

    try {
        await apiRequest("/auth/register", "POST", {
            username: $("registerUsername").value,
            email: $("registerEmail").value,
            password: $("registerPassword").value
        });

        $("loginEmail").value = $("registerEmail").value;

        event.target.reset();

        showSection("loginSection");
        showMessage("Account created successfully!");

    } catch (error) {
        showMessage(error.message, true);
    }
});

// Login

$("loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    try {
        const data = await apiRequest("/auth/login", "POST", {
            email: $("loginEmail").value,
            password: $("loginPassword").value
        });

        token = data.token;

        sessionStorage.setItem("gameflixToken", token);

        event.target.reset();
        updateNavigation();
        showMessage("Welcome to GameFlix!");

        await loadGames();

    } catch (error) {
        showMessage(error.message, true);
    }
});

// Logout

$("logoutBtn").addEventListener("click", () => {
    token = null;
    games = [];

    sessionStorage.removeItem("gameflixToken");

    $("gameGrid").replaceChildren();
    $("profileUsername").textContent = "";
    $("profileEmail").textContent = "";
    $("profileId").textContent = "";

    updateNavigation();
    showSection("homeSection");
    showMessage("You have been signed out.");
});

// User profile

async function loadProfile() {
    if (!requireLogin()) return;

    try {
        const user = await apiRequest("/users/me");

        $("profileUsername").textContent = user.username;
        $("profileEmail").textContent = user.email;
        $("profileId").textContent = user.id;

        $("profileAvatar").textContent =
            user.username.charAt(0).toUpperCase();

        showSection("profileSection");

    } catch (error) {
        showMessage(error.message, true);
    }
}

// Game catalog

async function loadGames() {
    if (!requireLogin()) return;

    try {
        games = await apiRequest("/games");

        $("gameSearch").value = "";

        renderGames(games);
        showSection("gamesSection");

    } catch (error) {
        showMessage(error.message, true);
    }
}

function renderGames(gameList) {
    const grid = $("gameGrid");

    grid.replaceChildren();

    if (gameList.length === 0) {
        const message = document.createElement("p");

        message.textContent =
            "No games found. Add a game to your library.";

        grid.appendChild(message);
        return;
    }

    gameList.forEach(game => {
        const card = document.createElement("article");
        card.className = "game-card";
        card.onclick = () => showGameDetails(game);

        const cover = document.createElement("div");
        cover.className = "game-cover";

        const steamId = gameImages[game.title];

        if (steamId) {
            const image = document.createElement("img");

            image.src =
                `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/library_600x900.jpg`;

            image.alt = game.title;

            image.onerror = () => {
                cover.textContent = game.title;
            };

            cover.appendChild(image);
        } else {
            cover.textContent = game.title;
        }

        const info = document.createElement("div");
        info.className = "game-info";

        const genre = document.createElement("span");
        genre.className = "genre";
        genre.textContent = game.genre;

        const title = document.createElement("h3");
        title.textContent = game.title;

        const description = document.createElement("p");
        description.textContent = game.description;

        info.append(genre, title, description);
        card.append(cover, info);

        grid.appendChild(card);
    });
}

// Game search

$("gameSearch").addEventListener("input", event => {
    const search = event.target.value.toLowerCase();

    const filteredGames = games.filter(game => {
        return [game.title, game.genre, game.description]
            .some(value =>
                (value || "").toLowerCase().includes(search)
            );
    });

    renderGames(filteredGames);
});

// Add a game

$("addGameForm").addEventListener("submit", async event => {
    event.preventDefault();

    try {
        await apiRequest("/games", "POST", {
            title: $("gameTitle").value,
            genre: $("gameGenre").value,
            description: $("gameDescription").value
        });

        event.target.reset();

        showMessage("Game added successfully!");

        await loadGames();

    } catch (error) {
        showMessage(error.message, true);
    }
});

// Button controls

$("homeBtn").onclick = () => showSection("homeSection");

$("loginBtn").onclick = () => showSection("loginSection");

$("joinBtn").onclick = () => showSection("registerSection");

$("showRegisterBtn").onclick =
    () => showSection("registerSection");

$("showLoginBtn").onclick =
    () => showSection("loginSection");

$("browseBtn").onclick = loadGames;

$("exploreBtn").onclick = loadGames;

$("profileBtn").onclick = loadProfile;

$("addGameBtn").onclick = () => {
    if (requireLogin()) {
        showSection("addGameSection");
    }
};

// Initialize application

updateNavigation();
showSection("homeSection");

function showGameDetails(game) {
    $("detailsTitle").textContent = game.title;
    $("detailsGenre").textContent = game.genre;
    $("detailsDescription").textContent = game.description;

    const steamId = gameImages[game.title];

    $("detailsImage").hidden = !steamId;
    $("playGameBtn").hidden = !steamId;

    if (steamId) {
        $("detailsImage").src =
            `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/library_600x900.jpg`;

        $("playGameBtn").onclick = () => {
            window.open(
                `https://store.steampowered.com/app/${steamId}/`,
                "_blank",
                "noopener,noreferrer"
            );
        };
    }

    showSection("gameDetailsSection");
}

$("backToGamesBtn").onclick = loadGames;
