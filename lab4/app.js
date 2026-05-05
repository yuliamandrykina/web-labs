import { additionalUsers, randomUserMock } from "./FE4U-Lab3-mock.js";

const SUBJECTS = ["Mathematics","Physics","English","Computer Science","Dancing","Chess","Biology","Chemistry","Law","Art","Medicine","Statistics"];
let sortConfig = { key: null, asc: true };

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

let db = [...randomUserMock, ...additionalUsers].map(normalize);

const getInitials = (n) => n.split(' ').map(s => s[0]).join('.').toUpperCase();

function renderTeachers(list) {
    const grid = document.getElementById('teachersGrid');
    if (!grid) return;
    grid.innerHTML = list.map(u => `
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
}

function renderStats(list) {
    const tbody = document.getElementById('statsBody');
    if (!tbody) return;
    tbody.innerHTML = list.map(u => `
        <tr>
            <td>${u.full_name}</td>
            <td>${u.course}</td>
            <td>${u.age}</td>
            <td>${u.gender}</td>
            <td>${u.country}</td>
        </tr>
    `).join('');
}

function renderFavorites() {
    const strip = document.getElementById('favoritesStrip');
    if (!strip) return;
    strip.innerHTML = db.filter(u => u.favorite).map(u => `
        <article class="person-card" onclick="showTeacherInfo('${u.id}')">
            <div class="pic-wrap">
                <div class="pic-ring ${!u.picture_thumbnail ? 'monogram' : ''}">
                    ${u.picture_thumbnail ? `<img src="${u.picture_thumbnail}">` : `<span>${getInitials(u.full_name)}</span>`}
                </div>
            </div>
            <h3>${u.full_name.split(' ').join('<br>')}</h3>
            <p class="location">${u.country}</p>
        </article>
    `).join('');
}

function applyFilters() {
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
    renderTeachers(f);
}

document.getElementById('searchBtn').onclick = () => {
    const q = document.getElementById('searchInput').value.toLowerCase();
    renderTeachers(db.filter(u =>
        u.full_name.toLowerCase().includes(q) ||
        u.note.toLowerCase().includes(q) ||
        u.age.toString() === q
    ));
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

document.getElementById('addTeacherForm').onsubmit = (e) => {
    e.preventDefault();
    db.push(normalize(Object.fromEntries(new FormData(e.target).entries())));
    window.openModal('modal-add');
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
    renderTeachers(db);
    renderStats(db);
    renderFavorites();
}

init();