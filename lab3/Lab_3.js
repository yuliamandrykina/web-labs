import { additionalUsers, randomUserMock } from "./FE4U-Lab3-mock.js";

const SUBJECTS = ["Mathematics","Physics","English","Computer Science","Dancing","Chess","Biology","Chemistry","Law","Art","Medicine","Statistics"];

function normalize(x) {
    return {
        gender: x.gender, title: x.name?.title || x.title,
        full_name: x.full_name || [x.name?.first, x.name?.last].filter(Boolean).join(" "),
        city: x.location?.city || x.city, state: x.location?.state || x.state,
        country: x.location?.country || x.country, postcode: x.location?.postcode || x.postcode,
        coordinates: x.location?.coordinates || x.coordinates,
        timezone: x.location?.timezone || x.timezone,
        email: x.email, b_date: x.dob?.date || x.b_date,
        age: x.dob?.age || x.age, phone: x.phone,
        picture_large: x.picture?.large || x.picture_large,
        picture_thumbnail: x.picture?.thumbnail || x.picture_thumbnail,
        id: x.login?.uuid || x.id?.value || crypto.randomUUID(),
        favorite: x.favorite ?? false,
        course: x.course || SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)],
        bg_color: x.bg_color || "#ffffff", note: x.note || ""
    };
}

function merge(primary, secondary = []) {
    const seen = new Set();
    return [...primary, ...secondary].map(normalize).filter(u => {
        if (seen.has(u.email)) return false;
        seen.add(u.email);
        return true;
    });
}

function isValid(u) {
    const starts = s => typeof s === "string" && /^[A-ZА-Я]/.test(s);
    return starts(u.full_name) && starts(u.state) && starts(u.city) && starts(u.country)
        && typeof u.gender === "string"
        && (u.note === "" || starts(u.note))
        && typeof u.age === "number"
        && /^[\d\s()+-]{7,20}$/.test(u.phone || "")
        && /@/.test(u.email || "");
}

function applyFilter(list, params) {
    return list.filter(u => Object.entries(params).every(([key, val]) => {
        if (key === "age" && val?.op) {
            const n = val.num;
            return val.op === ">" ? u.age > n : val.op === "<" ? u.age < n
                : val.op === ">=" ? u.age >= n : u.age <= n;
        }
        return u[key] === val;
    }));
}

function applySort(list, key, order = "asc") {
    return [...list].sort((a, b) => {
        const x = key.includes("date") ? Date.parse(a.b_date) : a[key];
        const y = key.includes("date") ? Date.parse(b.b_date) : b[key];
        if (x === y) return 0;
        return (x > y ? 1 : -1) * (order === "desc" ? -1 : 1);
    });
}

const findOne = (list, term) =>
    list.find(u => [u.full_name, u.note].some(f => f?.includes?.(term)) || u.age === term);

const ratio = (list, params) =>
    !list.length ? 0 : Math.round(applyFilter(list, params).length / list.length * 10000) / 100;

const db = merge(randomUserMock, additionalUsers);

console.log("Нормалізовано:", db.length, "записів");
console.log("Запис[0] валідний:", isValid(db[0]));
console.log("Жінки з Німеччини:", applyFilter(db, { gender: "female", country: "Germany" }).length);
console.log("Топ-3 за віком (спад):", applySort(db, "age", "desc").slice(0, 3).map(u => `${u.full_name} (${u.age})`));
console.log("Пошук 'an':", findOne(db, "an")?.full_name);
console.log("% улюблених:", ratio(db, { favorite: true }) + "%");