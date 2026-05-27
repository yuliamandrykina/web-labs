const SUBJECTS = ["Mathematics","Physics","English","Computer Science","Dancing","Chess","Biology","Chemistry","Law","Art","Medicine","Statistics"];
let apiPage = 1;
let gridPage = 1;
const PAGE_SIZE = 10;
let favoritesOffset = 0;
const FAV_DISPLAY_COUNT = 5;

let db = [];
let chartInstance = null;

function normalize(x) {
    return {
        gender: x.gender || "male",
        full_name: x.full_name || _.compact([x.name?.first, x.name?.last]).join(" "),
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
        note: x.note || "",
        coordinates: {
            lat: parseFloat(x.location?.coordinates?.latitude || 0),
            lng: parseFloat(x.location?.coordinates?.longitude || 0)
        }
    };
}

async function fetchUsers(count) {
    const res = await fetch(`https://randomuser.me/api/?results=${count}&page=${apiPage}&seed=teachinder`);
    const data = await res.json();
    apiPage++;
    return _.map(data.results, normalize);
}

function getDaysToBirthday(dateStr) {
    if (!dateStr) return "Unknown";
    const today = dayjs();
    const bday = dayjs(dateStr);

    let nextBday = bday.year(today.year());

    if (nextBday.isBefore(today, 'day')) {
        nextBday = nextBday.add(1, 'year');
    }

    return nextBday.diff(today, 'day');
}

const getInitials = (n) => _.join(_.map(_.split(n, ' '), s => s[0]), '.').toUpperCase();

function paginate(list, page) {
    return _.slice(list, (page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

function renderPagination(total, currentPage, containerId, onPageClick) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    const pages = getPageNumbers(currentPage, totalPages);
    const firstBtn = currentPage > 1 ? `<a href="#" data-page="1">First</a>` : '';
    const lastBtn = currentPage < totalPages ? `<a href="#" data-page="${totalPages}">Last</a>` : '';

    container.innerHTML = firstBtn + _.map(pages, p =>
        p === '...'
            ? `<span>...</span>`
            : `<a href="#" class="${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</a>`
    ).join('') + lastBtn;

    document.querySelectorAll(`#${containerId} a[data-page]`).forEach(a => {
        a.onclick = (e) => { e.preventDefault(); onPageClick(Number(a.dataset.page)); };
    });
}

function getPageNumbers(current, total) {
    if (total <= 5) return _.range(1, total + 1);
    if (current <= 3) return [1, 2, 3, '...'];
    if (current >= total - 2) return ['...', total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...'];
}

function renderTeachers(list) {
    const grid = document.getElementById('teachersGrid');
    if (!grid) return;

    const paginated = paginate(list, gridPage);
    grid.innerHTML = _.map(paginated, u => `
        <article class="person-card" onclick="showTeacherInfo('${u.id}')">
            <div class="pic-wrap">
                <div class="pic-ring ${!u.picture_large ? 'monogram' : ''}" style="border-color: ${u.bg_color}">
                    ${u.picture_large ? `<img src="${u.picture_large}">` : `<span>${getInitials(u.full_name)}</span>`}
                </div>
                ${u.favorite ? '<span class="star-badge">&#9733;</span>' : ''}
            </div>
            <h3>${_.join(_.split(u.full_name, ' '), '<br>')}</h3>
            <p class="discipline">${u.course}</p>
            <p class="location">${u.country}</p>
        </article>
    `).join('');

    renderPagination(list.length, gridPage, 'gridPagination', (p) => { gridPage = p; renderTeachers(list); });
}

function renderStats(list) {
    const canvas = document.getElementById('statsChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const subjectCounts = _.countBy(list, 'course');
    const labels = _.keys(subjectCounts);
    const data = _.values(subjectCounts);

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                label: 'Teachers by Speciality',
                data: data,
                backgroundColor: [
                    '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
                    '#FF9F40', '#C9A84C', '#8D6E63', '#4CAF50', '#F44336'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' }
            }
        }
    });
}

function renderFavorites() {
    const strip = document.getElementById('favoritesStrip');
    if (!strip) return;

    const favorites = _.filter(db, 'favorite');
    const visibleFavs = _.slice(favorites, favoritesOffset, favoritesOffset + FAV_DISPLAY_COUNT);

    strip.innerHTML = _.map(visibleFavs, u => `
        <article class="person-card" onclick="showTeacherInfo('${u.id}')">
            <div class="pic-wrap">
                <div class="pic-ring ${!u.picture_thumbnail ? 'monogram' : ''}">
                    ${u.picture_thumbnail ? `<img src="${u.picture_thumbnail}">` : `<span>${getInitials(u.full_name)}</span>`}
                </div>
            </div>
            <h3>${_.join(_.split(u.full_name, ' '), '<br>')}</h3>
            <p class="location">${u.country}</p>
        </article>
    `).join('');

    const prevBtn = document.querySelector('.nav-btn--prev');
    const nextBtn = document.querySelector('.nav-btn--next');

    if (prevBtn) prevBtn.disabled = (favoritesOffset === 0);
    if (nextBtn) nextBtn.disabled = (favoritesOffset >= favorites.length - FAV_DISPLAY_COUNT);
}

function setupFavNavigation() {
    const prevBtn = document.querySelector('.nav-btn--prev');
    const nextBtn = document.querySelector('.nav-btn--next');

    if (prevBtn) prevBtn.onclick = () => {
        favoritesOffset--;
        if (favoritesOffset < 0) favoritesOffset = 0;
        renderFavorites();
    };
    if (nextBtn) nextBtn.onclick = () => {
        const favorites = _.filter(db, 'favorite');
        favoritesOffset++;
        if (favoritesOffset > favorites.length - FAV_DISPLAY_COUNT) {
            favoritesOffset = Math.max(0, favorites.length - FAV_DISPLAY_COUNT);
        }
        renderFavorites();
    };
}
setupFavNavigation();

function getFiltered() {
    const age = document.getElementById('filterAge').value;
    const sex = document.getElementById('filterSex').value;
    const region = document.getElementById('filterRegion').value;
    const photo = document.getElementById('filterPhoto').checked;
    const fav = document.getElementById('filterFavorite').checked;

    return _.filter(db, u => {
        let matchAge = true, matchSex = true, matchRegion = true, matchPhoto = true, matchFav = true;

        if (age !== 'all') {
            const bounds = age.includes('+') ? [51, 100] : _.map(_.split(age, '-'), Number);
            matchAge = u.age >= bounds[0] && u.age <= bounds[1];
        }
        if (sex !== 'all') matchSex = u.gender === sex;
        if (photo) matchPhoto = !!u.picture_large;
        if (fav) matchFav = u.favorite;
        if (region !== 'all') {
            const euro = ["Ukraine", "Germany", "France", "Norway", "Denmark", "Poland", "Belarus"];
            matchRegion = (region === 'Europe') ? _.includes(euro, u.country) : u.country === "United States";
        }

        return matchAge && matchSex && matchRegion && matchPhoto && matchFav;
    });
}

function applyFilters() {
    gridPage = 1;
    const filtered = _.orderBy(getFiltered(), ['full_name'], ['asc']);
    renderTeachers(filtered);
    renderStats(filtered);
}

document.getElementById('searchBtn').onclick = () => {
    const q = _.toLower(document.getElementById('searchInput').value);

    const filtered = _.filter(db, u =>
        _.includes(_.toLower(u.full_name), q) ||
        _.includes(_.toLower(u.note), q) ||
        _.toString(u.age) === q
    );

    gridPage = 1;
    renderTeachers(filtered);
    renderStats(filtered);
};

window.openModal = (id) => {
    const el = document.getElementById(id);
    const v = el.style.display === 'flex';
    el.style.display = v ? 'none' : 'flex';
    document.body.style.overflow = v ? 'auto' : 'hidden';
};

window.showTeacherInfo = (id) => {
    const u = _.find(db, { id });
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
                    <p style="color: #c9a84c; font-weight: bold;">Days to next birthday: ${getDaysToBirthday(u.b_date)}</p>
                </div>
            </div>
        </div>
        <div class="profile-footer">
            <p>${u.note || ""}</p>
            <div id="teacherMap" style="height: 250px; width: 100%; margin-top: 15px; border-radius: 8px;"></div>
        </div>
    `;

    window.openModal('modal-info');

    if (u.coordinates && u.coordinates.lat && u.coordinates.lng) {
        setTimeout(() => {
            if (window.teacherMapInstance) {
                window.teacherMapInstance.remove();
            }
            const map = L.map('teacherMap').setView([u.coordinates.lat, u.coordinates.lng], 5);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
            L.marker([u.coordinates.lat, u.coordinates.lng]).addTo(map)
                .bindPopup(u.city)
                .openPopup();

            window.teacherMapInstance = map;
        }, 150);
    } else {
        document.getElementById('teacherMap').innerHTML = '<p>Location data not available for this user.</p>';
    }
};

window.toggleFavorite = (id) => {
    const u = _.find(db, { id });
    if (u) {
        u.favorite = !u.favorite;
        init();
        window.showTeacherInfo(id);
    }
};

function validateUser(u) {
    const isCap = s => _.isString(s) && s.length > 0 && /^[A-ZА-ЯЄІЇҐ]/.test(s);

    if (!isCap(u.full_name)) { alert('Name must start with a capital letter'); return false; }
    if (!isCap(u.city))      { alert('City must start with a capital letter'); return false; }
    if (!isCap(u.country))   { alert('Country must start with a capital letter'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email)) { alert('Invalid email'); return false; }
    if (!/^[\d\s()+-]{7,20}$/.test(u.phone))          { alert('Invalid phone'); return false; }
    if (!_.inRange(u.age, 18, 101))                   { alert('Age must be 18–100'); return false; }

    return true;
}

document.getElementById('addTeacherForm').onsubmit = async (e) => {
    e.preventDefault();
    const newT = normalize(Object.fromEntries(new FormData(e.target).entries()));
    if (!validateUser(newT)) return;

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