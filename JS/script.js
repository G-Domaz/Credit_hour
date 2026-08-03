const API_URL = "https://script.google.com/macros/s/AKfycbxGfPfpl3i_mX63l0SguhvjXc4UmDdEEWy121Tii3u-B9xoj3tFr2uhGvRGCl9v7NNV/exec";

let allStudents = [];
let allCoursesMap = {};

document.addEventListener('DOMContentLoaded', function () {
    loadAllData();
    document.querySelectorAll('.panel').forEach(initPanel);
});

document.getElementById('previewBtn').addEventListener('click', () => {
    const panels = document.querySelectorAll('.panel');
    const payload = [];

    panels.forEach(panel => {
        const studentCard = panel.querySelector('.student-card');
        if (studentCard.style.display === 'none') return; // مفيش طالب متحدد في اللوحة دي

        const s = JSON.parse(panel.dataset.studentJson || '{}');
        const student = {
            code: s.code || '',
            name: s.name || '',
            nationalId: s.nationalId || '',
            level: s.level || '',
            department: s.department || '',
            mobile: s.mobile || '',
            advisor: s.advisor || ''
        };

        const courses = [];
        panel.querySelectorAll('.courseCheck:checked').forEach(chk => {
            const row = chk.closest('tr');
            courses.push({
                name: row.children[1].textContent.trim(),
                hours: chk.dataset.hours
            });
        });

        payload.push({ student, courses });
    });

    if (payload.length === 0) {
        alert('يرجى اختيار طالب واحد على الأقل قبل المعاينة');
        return;
    }

    const encoded = encodeURIComponent(JSON.stringify(payload));
    window.open('summer.html?data=' + encoded, '_blank');
});

function loadAllData() {
    setAllLoading(true);

    fetch(API_URL + '?action=all')
        .then(res => res.json())
        .then(data => {
            allStudents = data.students || [];
            allCoursesMap = data.coursesMap || {};
            setAllLoading(false);
        })
        .catch(err => {
            setAllLoading(false);
            console.error(err);
            alert('حدث خطأ أثناء تحميل بيانات الطلاب والمقررات');
        });
}

function setAllLoading(show) {
    document.querySelectorAll('.loading-indicator').forEach(el => {
        el.style.display = show ? 'inline-flex' : 'none';
    });
}

/**
 * كل بانل (لوحة طالب) بيشتغل لوحده باستخدام العناصر الموجودة جواه فقط،
 * علشان اللوحتين يقدروا يشتغلوا في نفس الوقت من غير ما يأثروا على بعض.
 */
function initPanel(panel) {
    const els = {
        panel,
        searchInput: panel.querySelector('.searchStudent'),
        searchBtn: panel.querySelector('.btnSearch'),
        resultBox: panel.querySelector('.searchResult'),
        loadingIndicator: panel.querySelector('.loading-indicator'),

        studentCard: panel.querySelector('.student-card'),
        studentName: panel.querySelector('.studentName'),
        studentCode: panel.querySelector('.studentCode'),
        nationalID: panel.querySelector('.nationalID'),
        level: panel.querySelector('.level'),
        department: panel.querySelector('.department'),
        status: panel.querySelector('.status'),

        coursesSection: panel.querySelector('.courses-section'),
        coursesBody: panel.querySelector('.coursesBody'),
        hoursCount: panel.querySelector('.hoursCount'),
        selectedCourses: panel.querySelector('.selectedCourses'),
        selectedHours: panel.querySelector('.selectedHours'),
        resetBtn: panel.querySelector('.reset-btn')
    };

    let activeIndex = -1;

    els.searchInput.addEventListener('input', function () {
        const query = this.value.trim();
        activeIndex = -1;

        if (query.length < 2) {
            els.resultBox.innerHTML = '';
            return;
        }

        const matches = allStudents.filter(s =>
            String(s.name).indexOf(query) !== -1 ||
            String(s.code).indexOf(query) !== -1 ||
            String(s.nationalId).indexOf(query) !== -1
        );

        renderResults(matches, els);
    });

    els.searchInput.addEventListener('keydown', function (e) {
        const rows = els.resultBox.querySelectorAll('.result-row');
        if (rows.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeIndex = Math.min(activeIndex + 1, rows.length - 1);
            highlightRow(rows, activeIndex);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeIndex = Math.max(activeIndex - 1, 0);
            highlightRow(rows, activeIndex);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (activeIndex >= 0 && rows[activeIndex]) {
                rows[activeIndex].click();
            }
        } else if (e.key === 'Escape') {
            els.resultBox.innerHTML = '';
            activeIndex = -1;
        }
    });

    function highlightRow(rows, index) {
        rows.forEach(r => r.classList.remove('active'));
        if (rows[index]) {
            rows[index].classList.add('active');
            rows[index].scrollIntoView({ block: 'nearest' });
        }
    }

    els.searchBtn.addEventListener('click', () => {
        els.searchInput.dispatchEvent(new Event('input'));
    });

    els.coursesBody.addEventListener('change', e => {
        if (!e.target.classList.contains('courseCheck')) return;

        const checked = els.coursesBody.querySelectorAll('.courseCheck:checked');

        if (checked.length > 4) {
            e.target.checked = false;
            alert('لا يمكن اختيار أكثر من 4 مواد (8 ساعات) في نفس الوقت');
        }

        updateHours(els);
        toggleCourseLimit(els);
    });

    els.resetBtn.addEventListener('click', () => {
        els.coursesBody.querySelectorAll('.courseCheck').forEach(chk => chk.checked = false);
        updateHours(els);
        toggleCourseLimit(els);
    });
}

function renderResults(students, els) {
    const box = els.resultBox;

    if (students.length === 0) {
        box.innerHTML = '<p class="no-results">لا يوجد طالب مطابق</p>';
        return;
    }

    let html = `
        <table class="results-table">
            <thead>
                <tr>
                    <th>اسم الطالب</th>
                    <th>الكود</th>
                    <th>المستوى</th>
                    <th>الشعبة</th>
                </tr>
            </thead>
            <tbody>
    `;

    students.forEach((s, i) => {
        html += `
            <tr class="result-row" data-index="${i}">
                <td>${s.name}</td>
                <td>${s.code}</td>
                <td>${s.level}</td>
                <td>${s.department}</td>
            </tr>
        `;
    });

    html += `</tbody></table>`;
    box.innerHTML = html;

    box.querySelectorAll('.result-row').forEach(row => {
        row.addEventListener('click', () => {
            const s = students[row.dataset.index];
            displayStudent(s, els);
            box.innerHTML = '';
            els.searchInput.value = s.name;
        });
    });
}

function displayStudent(s, els) {
    els.studentName.textContent = s.name;
    els.studentCode.textContent = s.code;
    els.nationalID.textContent = s.nationalId;
    els.level.textContent = s.level;
    els.department.textContent = s.department;
    els.status.textContent = s.status;

    els.panel.dataset.studentJson = JSON.stringify(s);

    els.studentCard.style.display = 'block';
    els.coursesSection.style.display = 'block';

    loadFailedCourses(s.code, els);
}

function loadFailedCourses(code, els) {
    // المقررات محملة مسبقًا مع الطلاب، فبنعرضها فورًا من غير أي طلب جديد للسيرفر
    const courses = allCoursesMap[String(code).trim()] || [];
    renderCourses(courses, els);
}

function renderCourses(courses, els) {
    if (courses.length === 0) {
        els.coursesBody.innerHTML = '<tr><td colspan="4">لا يوجد مقررات راسب بها الطالب</td></tr>';
        updateHours(els);
        return;
    }

    els.coursesBody.innerHTML = courses.map(c => `
        <tr>
            <td><input type="checkbox" class="courseCheck" data-hours="${c.hours}"></td>
            <td>${c.name}</td>
            <td>${c.hours}</td>
            <td><span class="fail">${c.letter}</span></td>
        </tr>
    `).join('');

    updateHours(els);
    toggleCourseLimit(els);
}

function toggleCourseLimit(els) {
    const checkedCount = els.coursesBody.querySelectorAll('.courseCheck:checked').length;
    const limitReached = checkedCount >= 4;

    els.coursesBody.querySelectorAll('.courseCheck').forEach(chk => {
        if (!chk.checked) {
            chk.disabled = limitReached;
        }
    });
}

function updateHours(els) {
    let totalHours = 0, count = 0;

    els.coursesBody.querySelectorAll('.courseCheck:checked').forEach(chk => {
        totalHours += parseInt(chk.dataset.hours);
        count++;
    });

    els.hoursCount.textContent = totalHours;
    els.selectedCourses.textContent = count;
    els.selectedHours.textContent = totalHours;
}

function closeMessage() {
    document.getElementById('messageBox').style.display = 'none';
}