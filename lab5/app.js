const SUBJECTS = ["Mathematics","Physics","English","Computer Science","Dancing","Chess","Biology","Chemistry","Law","Art","Medicine","Statistics"];
let sortConfig = { key: null, asc: true };
let apiPage = 1;
let gridPage = 1;
let tablePage = 1;
const PAGE_SIZE = 10;
let favoritesOffset = 0;
const FAV_DISPLAY_COUNT = 5;

function normalize(x) {
    return {
        gender: x.gender || "male",
        full_name: x.full_name || [x.name?.first, x.name?.last].filter(Boolean).join(" "),
        city: x.location?.city || x.city || "Unknown",
        country: x.location?.country || x.country || "Unknown",
        email: x.email || "",
        b_date: x.dob?.date || x.b_date || null,
        age: x.dob?.age || x.age || 30,
        phone: x.phone || "",
        picture_large: x.picture?.large || x.picture_large || null,
        picture_thumbnail: x.picture?.thumbnail || x.picture_thumbnail || null,
        id: x.login?.uuid || x.id?.value || Math.random().toString(36).substr(2, 9),
        favorite: x.favorite ?? false,
        course: x.course || SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)],
        bg_color: x.bg_color || "#ffffff",
        note: x.note || ""
    };
}

let db = [];

async function fetchUsers(count) {
    const res = await fetch(`https://randomuser.me/api/?results=${count}&page=${apiPage}&seed=teachinder`);
    const data = await res.json();
    apiPage++;
    return data.results.map(normalize);
}

const getInitials = (n) => n.split(' ').map(s => s[0]).join('.').toUpperCase();

function paginate(list, page) {
    return list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

function renderPagination(total, currentPage, containerId, onPageClick) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    const pages = getPageNumbers(currentPage, totalPages);
    const firstBtn = currentPage > 1
        ? `<a href="#" data-page="1">First</a>`
        : '';

    const lastBtn = currentPage < totalPages
        ? `<a href="#" data-page="${totalPages}">Last</a>`
        : '';

    container.innerHTML = firstBtn + pages.map(p =>
        p === '...'
            ? `<span>...</span>`
            : `<a href="#" class="${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</a>`
    ).join('') + lastBtn;

    container.querySelectorAll('a[data-page]').forEach(a => {
        a.onclick = (e) => { e.preventDefault(); onPageClick(Number(a.dataset.page)); };
    });
}

function getPageNumbers(current, total) {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, '...'];
    if (current >= total - 2) return ['...', total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...'];
}

function renderTeachers(list) {
    const grid = document.getElementById('teachersGrid');
    if (!grid) return;
    grid.innerHTML = paginate(list, gridPage).map(u => `
        <article class="person-card" onclick="showTeacherInfo('${u.id}')">
            <div class="pic-wrap">
                <div class="pic-ring ${!u.picture_large ? 'monogram' : ''}" style="border-color: ${u.bg_color}">
                    ${u.picture_large ? `<img src="${u.picture_large}">` : `<span>${getInitials(u.full_name)}</span>`}
                </div>
                ${u.favorite ? '<span class="star-badge">&#9733;</span>' : ''}
            </div>
            <h3>${u.full_name.split(' ').join('<br>')}</h3>
            <p class="discipline">${u.course}</p>
            <p class="location">${u.country}</p>
        </article>
    `).join('');
    renderPagination(list.length, gridPage, 'gridPagination', (p) => { gridPage = p; renderTeachers(list); });
}

function renderStats(list) {
    const tbody = document.getElementById('statsBody');
    if (!tbody) return;
    tbody.innerHTML = paginate(list, tablePage).map(u => `
        <tr>
            <td>${u.full_name}</td>
            <td>${u.course}</td>
            <td>${u.age}</td>
            <td>${u.gender}</td>
            <td>${u.country}</td>
        </tr>
    `).join('');
    renderPagination(list.length, tablePage, 'tablePagination', (p) => { tablePage = p; renderStats(list); });

    const countEl = document.getElementById('statsCount');
    if (countEl) countEl.textContent = `Total: ${list.length}`;
}

function setupFavNavigation() {
    const prevBtn = document.querySelector('.nav-btn--prev');
    const nextBtn = document.querySelector('.nav-btn--next');

    if (prevBtn) prevBtn.onclick = () => scrollFavs(-1);
    if (nextBtn) nextBtn.onclick = () => scrollFavs(1);
}

function scrollFavs(direction) {
    const favorites = db.filter(u => u.favorite);
    favoritesOffset += direction;

    if (favoritesOffset < 0) favoritesOffset = 0;
    if (favoritesOffset > favorites.length - FAV_DISPLAY_COUNT) {
        favoritesOffset = Math.max(0, favorites.length - FAV_DISPLAY_COUNT);
    }

    renderFavorites();
}

function renderFavorites() {
    const strip = document.getElementById('favoritesStrip');
    if (!strip) return;

    const favorites = db.filter(u => u.favorite);
    const visibleFavs = favorites.slice(favoritesOffset, favoritesOffset + FAV_DISPLAY_COUNT);

    strip.innerHTML = visibleFavs.map(u => `
        <article class="person-card" onclick="showTeacherInfo('${u.id}')">
            <div class="pic-wrap">
                <div class="pic-ring ${!u.picture_large ? 'monogram' : ''}">
                    ${u.picture_large ? `<img src="${u.picture_large}">` : `<span>${getInitials(u.full_name)}</span>`}
                </div>
            </div>
            <h3>${u.full_name.split(' ').join('<br>')}</h3>
            <p class="location">${u.country}</p>
        </article>
    `).join('');

    const prevBtn = document.querySelector('.nav-btn--prev');
    const nextBtn = document.querySelector('.nav-btn--next');

    if (prevBtn) prevBtn.disabled = (favoritesOffset === 0);
    if (nextBtn) nextBtn.disabled = (favoritesOffset >= favorites.length - FAV_DISPLAY_COUNT);
}

setupFavNavigation();

function getFiltered() {
    let f = [...db];
    const age = document.getElementById('filterAge').value;
    const sex = document.getElementById('filterSex').value;
    const region = document.getElementById('filterRegion').value;
    const photo = document.getElementById('filterPhoto').checked;
    const fav = document.getElementById('filterFavorite').checked;

    if (age !== 'all') {
        const [min, max] = age.includes('+') ? [51, 100] : age.split('-').map(Number);
        f = f.filter(u => u.age >= min && u.age <= max);
    }
    if (sex !== 'all') f = f.filter(u => u.gender === sex);
    if (photo) f = f.filter(u => u.picture_large);
    if (fav) f = f.filter(u => u.favorite);
    if (region !== 'all') {
        const euro = ["Ukraine", "Germany", "France", "Norway", "Denmark", "Poland", "Belarus"];
        f = (region === 'Europe') ? f.filter(u => euro.includes(u.country)) : f.filter(u => u.country === "United States");
    }
    return f;
}

function applyFilters() {
    gridPage = 1;
    tablePage = 1;
    const f = getFiltered();
    renderTeachers(f);
    renderStats(f);
}

document.getElementById('searchBtn').onclick = () => {
    const q = document.getElementById('searchInput').value.toLowerCase();
    const filtered = db.filter(u =>
        u.full_name.toLowerCase().includes(q) ||
        u.note.toLowerCase().includes(q) ||
        u.age.toString() === q
    );
    gridPage = 1;
    tablePage = 1;
    renderTeachers(filtered);
    renderStats(filtered);
};

document.querySelectorAll('#statsTable th[data-sort]').forEach(th => {
    th.style.cursor = 'pointer';
    th.onclick = () => {
        const key = th.dataset.sort;
        if (sortConfig.key === key) {
            sortConfig.asc = !sortConfig.asc;
        } else {
            sortConfig.key = key;
            sortConfig.asc = true;
        }
        db.sort((a, b) => {
            if (a[key] === b[key]) return 0;
            const res = a[key] > b[key] ? 1 : -1;
            return sortConfig.asc ? res : -res;
        });
        tablePage = 1;
        renderStats(db);
    };
});

window.openModal = (id) => {
    const el = document.getElementById(id);
    const v = el.style.display === 'flex';
    el.style.display = v ? 'none' : 'flex';
    document.body.style.overflow = v ? 'auto' : 'hidden';
};

window.showTeacherInfo = (id) => {
    const u = db.find(x => x.id === id);
    if (!u) return;
    const content = document.getElementById('infoContent');
    content.innerHTML = `
        <header>
            <h3>Teacher Info</h3>
            <span class="close-btn" onclick="openModal('modal-info')">&times;</span>
        </header>
        <div class="profile-body">
            <div class="profile-photo" style="background:${u.bg_color}">
                ${u.picture_large ? `<img src="${u.picture_large}" class="profile-img">` : `<div class="pic-ring monogram" style="height:100%; display:flex; align-items:center; justify-content:center; font-size:40px"><span>${getInitials(u.full_name)}</span></div>`}
            </div>
            <div class="profile-text">
                <div class="profile-title">
                    <h2>${u.full_name}</h2>
                    <span class="fav-toggle" onclick="toggleFavorite('${u.id}')" style="cursor:pointer">${u.favorite ? '&#9733;' : '&#9734;'}</span>
                </div>
                <div class="profile-meta">
                    <p class="subj">${u.course}</p>
                    <p>${u.city}, ${u.country}</p>
                    <p>${u.age}, ${u.gender}</p>
                    <a href="mailto:${u.email}" class="mail-link">${u.email}</a>
                    <p>${u.phone}</p>
                </div>
            </div>
        </div>
        <div class="profile-footer"><p>${u.note || ""}</p></div>
    `;
    window.openModal('modal-info');
};

window.toggleFavorite = (id) => {
    const u = db.find(x => x.id === id);
    if (u) {
        u.favorite = !u.favorite;
        init();
        window.showTeacherInfo(id);
        window.openModal('modal-info');
    }
};

function validateUser(u) {
    const isCap = s => typeof s === 'string' && s.length > 0 && /^[A-ZА-ЯЄІЇҐ]/.test(s);
    if (!isCap(u.full_name)) { alert('Name must start with a capital letter'); return false; }
    if (!isCap(u.city))      { alert('City must start with a capital letter'); return false; }
    if (!isCap(u.country))   { alert('Country must start with a capital letter'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email)) { alert('Invalid email'); return false; }
    if (!/^[\d\s()+-]{7,20}$/.test(u.phone))          { alert('Invalid phone'); return false; }
    if (u.age < 18 || u.age > 100)                    { alert('Age must be 18–100'); return false; }
    return true;
}

document.getElementById('addTeacherForm').onsubmit = async (e) => {
    e.preventDefault();
    const newT = normalize(Object.fromEntries(new FormData(e.target).entries()));
    if (!validateUser(newT)) return;

    try {
        await fetch('http://localhost:3001/teachers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newT)
        });
    } catch { }

    db.push(newT);
    window.openModal('modal-add');
    e.target.reset();
    init();
};

['filterAge', 'filterRegion', 'filterSex'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.onchange = applyFilters;
});
['filterPhoto', 'filterFavorite'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.onclick = applyFilters;
});

function init() {
    const f = getFiltered();
    renderTeachers(f);
    renderStats(f);
    renderFavorites();
}

fetchUsers(50).then(users => {
    db = users;
    init();
});