
// ======================================
// 1. DATA STORAGE
// ======================================

let memories = JSON.parse(
    localStorage.getItem("memories")
) || [];

let dreams = JSON.parse(
    localStorage.getItem("dreams")
) || [];

let selectedMood = "";

const moodEmojis = {
    Happy: "😊",
    Sad: "😢",
    Tired: "😴",
    Angry: "😡",
    Loved: "🥰"
};

// Calendar state
let calendarDate = new Date();
let selectedDate = "";


// ======================================
// 2. SAVE DATA
// ======================================

function saveMemories() {

    localStorage.setItem(
        "memories",
        JSON.stringify(memories)
    );

}

function saveDreams() {

    localStorage.setItem(
        "dreams",
        JSON.stringify(dreams)
    );

}


// ======================================
// 3. DATE HELPERS
// ======================================

function getMemoryDate(memory) {

    if (memory.dateISO) {
        return memory.dateISO;
    }

    // รองรับข้อมูลจากเวอร์ชันเดิม
    const oldDate = new Date(memory.date);

    if (isNaN(oldDate.getTime())) {
        return "";
    }

    return [
        oldDate.getFullYear(),
        String(oldDate.getMonth() + 1).padStart(2, "0"),
        String(oldDate.getDate()).padStart(2, "0")
    ].join("-");

}

function formatDate(dateString) {

    if (!dateString) return "";

    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(year, month - 1, day)
        .toLocaleDateString("en-US", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

}

function getTodayString() {

    const now = new Date();

    return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

}


// ======================================
// 4. PAGE NAVIGATION
// ======================================

const navItems = document.querySelectorAll(".nav-item");
const pages = document.querySelectorAll(".page");

navItems.forEach(button => {

    button.addEventListener("click", () => {

        const target = button.dataset.view;

        navItems.forEach(item =>
            item.classList.remove("active")
        );

        pages.forEach(page =>
            page.classList.remove("active")
        );

        button.classList.add("active");

        document.getElementById(target)
            .classList.add("active");

        document.getElementById("page-title")
            .textContent = button.textContent.trim();

        renderAll();

    });

});


// ======================================
// 5. HOME MOOD SELECTION
// ======================================

const moodButtons = document.querySelectorAll(".mood");

moodButtons.forEach(button => {

    button.addEventListener("click", () => {

        moodButtons.forEach(item =>
            item.classList.remove("selected")
        );

        button.classList.add("selected");

        selectedMood = button.dataset.mood;

        document.getElementById("selected-mood")
            .textContent =
            "Today's mood: " +
            moodEmojis[selectedMood] +
            " " + selectedMood;

    });

});


// ======================================
// 6. IMAGE COMPRESSION
// ======================================

function compressImage(file) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = event => {

            const image = new Image();

            image.onload = () => {

                const canvas = document.createElement("canvas");

                const maxSize = 900;

                let width = image.width;
                let height = image.height;

                if (width > height && width > maxSize) {

                    height *= maxSize / width;
                    width = maxSize;

                } else if (height > maxSize) {

                    width *= maxSize / height;
                    height = maxSize;

                }

                canvas.width = Math.round(width);
                canvas.height = Math.round(height);

                const context = canvas.getContext("2d");

                context.drawImage(
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", 0.7)
                );

            };

            image.onerror = reject;
            image.src = event.target.result;

        };

        reader.onerror = reject;

        reader.readAsDataURL(file);

    });

}


// ======================================
// 7. IMAGE PREVIEW
// ======================================

const imageInput = document.getElementById("diary-image");

imageInput.addEventListener("change", async function() {

    const preview = document.getElementById("image-preview");

    preview.replaceChildren();

    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Please select an image file.");

        this.value = "";

        return;

    }

    try {

        const imageData = await compressImage(file);

        const image = document.createElement("img");

        image.src = imageData;

        image.alt = "Memory preview";

        preview.appendChild(image);

    } catch (error) {

        alert("Unable to load this image.");

    }

});


// ======================================
// 8. ADD NEW MEMORY
// ======================================

document.getElementById("diary-form")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const title = document.getElementById("diary-title").value.trim();

        const content = document.getElementById("diary-content").value.trim();

        const mood = document.getElementById("diary-mood").value;

        const date = document.getElementById("diary-date").value;

        const file = imageInput.files[0];

        if (!title || !content || !mood || !date) {

            alert("Please complete all required fields.");

            return;

        }

        const submitButton = this.querySelector(
            'button[type="submit"]'
        );

        submitButton.disabled = true;

        try {

            let imageData = "";

            if (file) {

                imageData = await compressImage(file);

            }

            const memory = {

                id: Date.now(),

                title: title,

                content: content,

                mood: mood,

                dateISO: date,

                date: formatDate(date),

                image: imageData

            };

            memories.push(memory);

            saveMemories();

            this.reset();

            document.getElementById("image-preview")
                .replaceChildren();

            selectedDate = "";

            renderAll();

            alert("✨ Your memory has been saved!");

        } catch (error) {

            alert("Unable to save memory. Your browser storage may be full.");

        } finally {

            submitButton.disabled = false;

        }

    });


// ======================================
// 9. RENDER DIARY
// ======================================

function renderDiary() {

    const list = document.getElementById("diary-list");

    const keyword = document.getElementById("diary-search")
        .value.toLowerCase().trim();

    const mood = document.getElementById("mood-filter").value;

    list.replaceChildren();

    const filtered = memories.filter(memory => {

        const matchesSearch =
            memory.title.toLowerCase().includes(keyword) ||
            memory.content.toLowerCase().includes(keyword);

        const matchesMood =
            mood === "All" || memory.mood === mood;

        const matchesDate =
            !selectedDate ||
            getMemoryDate(memory) === selectedDate;

        return matchesSearch && matchesMood && matchesDate;

    });

    document.getElementById("memory-count")
        .textContent = filtered.length + " memories";

    if (filtered.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-memory";

        empty.textContent = "✨ No memories found.";

        list.appendChild(empty);

        return;

    }

    filtered.slice().sort((a, b) =>
        getMemoryDate(b).localeCompare(getMemoryDate(a))
    ).forEach(memory => {

        const card = document.createElement("div");

        card.className = "memory-card";

        const title = document.createElement("h3");

        title.textContent =
            moodEmojis[memory.mood] + " " + memory.title;

        const meta = document.createElement("div");

        meta.className = "memory-meta";

        meta.textContent =
            formatDate(getMemoryDate(memory)) +
            " • " + memory.mood;

        const content = document.createElement("p");

        content.className = "memory-content";

        content.textContent = memory.content;

        card.append(title, meta, content);

        if (memory.image) {

            const image = document.createElement("img");

            image.src = memory.image;

            image.alt = "Memory photo";

            image.className = "memory-image";

            card.appendChild(image);

        }

        const actions = document.createElement("div");

        actions.className = "memory-actions";

        const editButton = document.createElement("button");

        editButton.className = "edit-btn";

        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", () => {

            editMemory(memory.id);

        });

        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-btn";

        deleteButton.textContent = "🗑️ Delete";

        deleteButton.addEventListener("click", () => {

            deleteMemory(memory.id);

        });

        actions.append(editButton, deleteButton);

        card.appendChild(actions);

        list.appendChild(card);

    });

}


// ======================================
// 10. EDIT MEMORY
// ======================================

async function editMemory(id) {

    const memory = memories.find(item => item.id === id);

    if (!memory) return;

    const newTitle = prompt(
        "Edit memory title:",
        memory.title
    );

    if (newTitle === null) return;

    if (!newTitle.trim()) {

        alert("Title cannot be empty.");

        return;

    }

    const newContent = prompt(
        "Edit your memory:",
        memory.content
    );

    if (newContent === null) return;

    if (!newContent.trim()) {

        alert("Content cannot be empty.");

        return;

    }

    const newMood = prompt(
        "Enter mood: Happy, Sad, Tired, Angry, Loved",
        memory.mood
    );

    if (newMood === null) return;

    const validMoods = Object.keys(moodEmojis);

    if (!validMoods.includes(newMood.trim())) {

        alert("Invalid mood. Please use Happy, Sad, Tired, Angry or Loved.");

        return;

    }

    const newDate = prompt(
        "Enter date (YYYY-MM-DD):",
        getMemoryDate(memory)
    );

    if (newDate === null) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {

        alert("Please use YYYY-MM-DD format.");

        return;

    }

    const [year, month, day] = newDate.split("-").map(Number);

    const checkDate = new Date(year, month - 1, day);

    if (
        checkDate.getFullYear() !== year ||
        checkDate.getMonth() !== month - 1 ||
        checkDate.getDate() !== day
    ) {

        alert("Invalid date.");

        return;

    }

    memory.title = newTitle.trim();

    memory.content = newContent.trim();

    memory.mood = newMood.trim();

    memory.dateISO = newDate;

    memory.date = formatDate(newDate);

    // Keep the original image when editing text.

    saveMemories();

    renderAll();

    alert("✨ Memory updated!");

}


// ======================================
// 11. DELETE MEMORY
// ======================================

function deleteMemory(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this memory?"
    );

    if (!confirmed) return;

    memories = memories.filter(
        memory => memory.id !== id
    );

    saveMemories();

    renderAll();

}


// ======================================
// 12. SEARCH AND FILTER
// ======================================

document.getElementById("diary-search")
    .addEventListener("input", renderDiary);

document.getElementById("mood-filter")
    .addEventListener("change", renderDiary);


// ======================================
// 13. CALENDAR
// ======================================

function renderCalendar() {

    const calendar = document.getElementById("calendar");

    calendar.replaceChildren();

    const year = calendarDate.getFullYear();

    const month = calendarDate.getMonth();

    document.getElementById("calendar-month")
        .textContent = calendarDate.toLocaleDateString(
            "en-US",
            {
                month: "long",
                year: "numeric"
            }
        );

    const weekdays = [
        "Sun", "Mon", "Tue", "Wed",
        "Thu", "Fri", "Sat"
    ];

    weekdays.forEach(day => {

        const heading = document.createElement("div");

        heading.className = "calendar-day";

        heading.textContent = day;

        calendar.appendChild(heading);

    });

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(year, month + 1, 0).getDate();

    const today = getTodayString();

    for (let i = 0; i < firstDay; i++) {

        const blank = document.createElement("div");

        calendar.appendChild(blank);

    }

    for (let day = 1; day <= totalDays; day++) {

        const dateString = [
            year,
            String(month + 1).padStart(2, "0"),
            String(day).padStart(2, "0")
        ].join("-");

        const hasMemory = memories.some(
            memory => getMemoryDate(memory) === dateString
        );

        const button = document.createElement("button");

        button.className = "calendar-date";

        button.textContent = day;

        if (hasMemory) {

            button.classList.add("has-memory");

            const dot = document.createElement("span");

            dot.className = "memory-dot";

            dot.textContent = "✦";

            button.appendChild(dot);

        }

        if (dateString === today) {

            button.classList.add("today");

        }

        if (dateString === selectedDate) {

            button.classList.add("selected");

        }

        button.addEventListener("click", () => {

            selectedDate =
                selectedDate === dateString ? "" : dateString;

            renderCalendar();

            renderDiary();

        });

        calendar.appendChild(button);

    }

}


// ======================================
// 14. CALENDAR NAVIGATION
// ======================================

document.getElementById("prev-month")
    .addEventListener("click", () => {

        calendarDate.setMonth(
            calendarDate.getMonth() - 1
        );

        renderCalendar();

    });

document.getElementById("next-month")
    .addEventListener("click", () => {

        calendarDate.setMonth(
            calendarDate.getMonth() + 1
        );

        renderCalendar();

    });


// ======================================
// 15. DASHBOARD
// ======================================

function updateDashboard() {

    document.getElementById("total-memories")
        .textContent = memories.length;

    document.getElementById("total-dreams")
        .textContent = dreams.length;

    document.getElementById("total-stars")
        .textContent = memories.length + dreams.length;

}


// ======================================
// 16. MY UNIVERSE
// ======================================

function createUniverse() {
    const field = document.getElementById("star-field");
    const message = document.getElementById("universe-message");

    field.replaceChildren();

    const allEntries = [
        ...memories.map(item => ({
            ...item,
            entryType: "memory"
        })),

        ...dreams.map(item => ({
            ...item,
            entryType: "dream"
        }))
    ];

    const total = allEntries.length;

    if (total === 0) {
        message.textContent = "Start writing to create your universe.";
        return;
    }

    message.textContent =
        `Your universe has ${total} beautiful stars ✨`;

    allEntries.forEach((item, index) => {
        const star = document.createElement("button");

        star.type = "button";
        star.className = item.entryType === "memory"
            ? "star memory-star"
            : "star dream-star";

        star.textContent = "✦";

        // กระจายดาวภายในพื้นที่จักรวาล
        const left = 5 + (index * 37 % 90);
        const top = 8 + (index * 53 % 80);

        star.style.left = left + "%";
        star.style.top = top + "%";
        star.style.animationDelay = (index * 0.3) + "s";

        star.title = item.title || "Untitled";

        // คลิกดาวเพื่อดูรายละเอียด
        star.addEventListener("click", () => {
            alert("Star clicked!");
            openMemoryPopup(item);
});

        field.appendChild(star);
    });
}


// ======================================
// 17. MOOD STATISTICS
// ======================================

function renderStatistics() {

    const container =
        document.getElementById("mood-statistics");

    container.replaceChildren();

    const counts = {
        Happy: 0,
        Sad: 0,
        Tired: 0,
        Angry: 0,
        Loved: 0
    };

    memories.forEach(memory => {

        if (counts[memory.mood] !== undefined) {

            counts[memory.mood]++;

        }

    });

    const total = memories.length;

    Object.keys(counts).forEach(mood => {

        const count = counts[mood];

        const percent = total === 0
            ? 0
            : (count / total) * 100;

        const row = document.createElement("div");

        row.className = "mood-row";

        const label = document.createElement("span");

        label.textContent =
            moodEmojis[mood] + " " + mood;

        const bar = document.createElement("div");

        bar.className = "mood-bar";

        const fill = document.createElement("div");

        fill.className = "mood-fill";

        fill.style.width = percent + "%";

        const number = document.createElement("span");

        number.textContent = count;

        bar.appendChild(fill);

        row.append(label, bar, number);

        container.appendChild(row);

    });

}


// ======================================
// 18. RENDER ALL
// ======================================

function renderAll() {

    updateDashboard();

    renderDiary();

    renderCalendar();

    renderDreams();

    createUniverse();

    renderStatistics();

}


// ======================================
// 19. DREAM JOURNAL
// ======================================

const dreamEmojis = {
    Good: "🌈",
    Strange: "🌀",
    Nightmare: "🌑",
    Normal: "💭"
};

const dreamLabels = {
    Good: "Good Dream",
    Strange: "Strange Dream",
    Nightmare: "Nightmare",
    Normal: "Normal Dream"
};


// ADD DREAM

document.getElementById("dream-form")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const title = document.getElementById("dream-title").value.trim();
        const content = document.getElementById("dream-content").value.trim();
        const date = document.getElementById("dream-date").value;
        const type = document.getElementById("dream-type").value;

        const file = document.getElementById("dream-image").files[0];

        if (!title || !content || !date || !type) {
            alert("Please complete all required fields.");
            return;
        }

        const button = this.querySelector('button[type="submit"]');
        button.disabled = true;

        try {

            let imageData = "";

            if (file) {
                if (!file.type.startsWith("image/")) {
                    alert("Please select an image file.");
                    return;
                }

                imageData = await compressImage(file);
            }

            const dream = {
                id: Date.now(),
                title: title,
                content: content,
                dateISO: date,
                type: type,
                image: imageData
            };

            dreams.push(dream);

            saveDreams();

            this.reset();

            document.getElementById("dream-date").value =
                getTodayString();

            document.getElementById("dream-image-preview")
                .replaceChildren();

            renderAll();

            alert("🌙 Your dream has been saved!");

        } catch (error) {

            alert("Unable to save dream. Browser storage may be full.");

        } finally {

            button.disabled = false;

        }

    });


// RENDER DREAMS

function renderDreams() {

    const list = document.getElementById("dream-list");

    const keyword = document.getElementById("dream-search")
        .value.toLowerCase().trim();

    const selectedType = document.getElementById("dream-type-filter").value;

    list.replaceChildren();

    const filtered = dreams.filter(dream => {

        const matchesSearch =
            (dream.title || "").toLowerCase().includes(keyword) ||
            (dream.content || "").toLowerCase().includes(keyword);

        const matchesType =
            selectedType === "All" ||
            dream.type === selectedType;

        return matchesSearch && matchesType;

    });

    document.getElementById("dream-count")
        .textContent = filtered.length + " dreams";

    if (filtered.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-memory";
        empty.textContent = "🌙 No dreams found yet.";

        list.appendChild(empty);

        return;
    }

    filtered.slice().sort((a, b) =>
        (b.dateISO || "").localeCompare(a.dateISO || "")
    ).forEach(dream => {

        const card = document.createElement("div");
        card.className = "memory-card";

        const title = document.createElement("h3");

        title.textContent =
            (dreamEmojis[dream.type] || "🌙") +
            " " + dream.title;

        const meta = document.createElement("div");
        meta.className = "memory-meta";

        meta.textContent =
            formatDate(dream.dateISO) +
            " • " +
            (dreamLabels[dream.type] || "Dream");

        const content = document.createElement("p");
        content.className = "memory-content";
        content.textContent = dream.content;

        card.append(title, meta, content);

        if (dream.image) {

            const image = document.createElement("img");

            image.src = dream.image;
            image.alt = "Dream image";
            image.className = "memory-image";

            card.appendChild(image);

        }

        const actions = document.createElement("div");
        actions.className = "memory-actions";

        const editButton = document.createElement("button");

        editButton.className = "edit-btn";
        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", () => {
            editDream(dream.id);
        });

        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-btn";
        deleteButton.textContent = "🗑️ Delete";

        deleteButton.addEventListener("click", () => {
            deleteDream(dream.id);
        });

        actions.append(editButton, deleteButton);

        card.appendChild(actions);

        list.appendChild(card);

    });

}


// EDIT DREAM

function editDream(id) {

    const dream = dreams.find(item => item.id === id);

    if (!dream) return;

    const newTitle = prompt("Edit dream title:", dream.title);

    if (newTitle === null) return;

    if (!newTitle.trim()) {
        alert("Title cannot be empty.");
        return;
    }

    const newContent = prompt("Edit dream description:", dream.content);

    if (newContent === null) return;

    if (!newContent.trim()) {
        alert("Description cannot be empty.");
        return;
    }

    const newType = prompt(
        "Dream type: Good, Strange, Nightmare, Normal",
        dream.type
    );

    if (newType === null) return;

    const validTypes = Object.keys(dreamEmojis);

    if (!validTypes.includes(newType.trim())) {
        alert("Invalid dream type.");
        return;
    }

    const newDate = prompt(
        "Enter date (YYYY-MM-DD):",
        dream.dateISO
    );

    if (newDate === null) return;

    const dateParts = newDate.split("-").map(Number);

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(newDate) ||
        dateParts.length !== 3
    ) {
        alert("Invalid date format.");
        return;
    }

    const [year, month, day] = dateParts;
    const checkDate = new Date(year, month - 1, day);

    if (
        checkDate.getFullYear() !== year ||
        checkDate.getMonth() !== month - 1 ||
        checkDate.getDate() !== day
    ) {
        alert("Invalid date.");
        return;
    }

    dream.title = newTitle.trim();
    dream.content = newContent.trim();
    dream.type = newType.trim();
    dream.dateISO = newDate;

    saveDreams();

    renderAll();

    alert("✨ Dream updated!");

}


// DELETE DREAM

function deleteDream(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this dream?"
    );

    if (!confirmed) return;

    dreams = dreams.filter(dream => dream.id !== id);

    saveDreams();

    renderAll();

}


// DREAM SEARCH AND FILTER

document.getElementById("dream-search")
    .addEventListener("input", renderDreams);

document.getElementById("dream-type-filter")
    .addEventListener("change", renderDreams);


// DREAM IMAGE PREVIEW

document.getElementById("dream-image")
    .addEventListener("change", async function() {

        const preview =
            document.getElementById("dream-image-preview");

        preview.replaceChildren();

        const file = this.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            this.value = "";
            return;
        }

        try {

            const imageData = await compressImage(file);

            const image = document.createElement("img");

            image.src = imageData;
            image.alt = "Dream preview";

            preview.appendChild(image);

        } catch (error) {

            alert("Unable to load this image.");

        }

    });


// INITIAL DREAM DATE

document.getElementById("dream-date").value =
    getTodayString();

// ======================================
// 19. INITIALIZE
// ======================================

// Set default date for new memories.

document.getElementById("diary-date").value =
    getTodayString();

// Render website.

renderAll();

// OPEN MEMORY POPUP
function openMemoryPopup(item) {
    alert(
        "Popup called!\n" +
        "Title: " + (item?.title || "ไม่มีชื่อเรื่อง") + "\n" +
        "Type: " + (item?.entryType || "ไม่มีประเภทข้อมูล") + "\n" +
        "Content: " + (item?.content || "ไม่มีเนื้อหา")
    );
}
// CLOSE POPUP
function closeMemoryPopup() {
    const popup = document.getElementById("memory-popup");

    popup.classList.remove("show");
    popup.style.display = "none";
}

// CLOSE BUTTON
document.getElementById("popup-close").addEventListener(
    "click",
    closeMemoryPopup
);

// CLICK OUTSIDE TO CLOSE
document.getElementById("memory-popup").addEventListener(
    "click",
    function(event) {
        if (event.target === this) {
            closeMemoryPopup();
        }
    }
);

// ESCAPE KEY TO CLOSE
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeMemoryPopup();
    }
});
