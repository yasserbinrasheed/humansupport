// script.js

// Mock Data Structure
let requests = [
    {
        id: 'REQ-1001',
        empId: '8093',
        name: 'أحمد محمود',
        type: 'مساعدة دراسية (رسوم)',
        status: 'قيد الدراسة', // تم الاستلام, قيد الدراسة, مقابلة محددة, مقبول, مرفوض
        date: '2023-10-01',
        details: 'احتاج إلى مساعدة لدفع رسوم الأبناء في المدرسة بسبب ظروف مالية طارئة.',
        interviewUrl: '',
        interviewDate: '',
        attachments: ['فاتورة_المدرسة.pdf', 'بطاقة_الهوية.jpg']
    },
    {
        id: 'REQ-1002',
        empId: '98765',
        name: 'سارة خالد',
        type: 'دعم أصحاب الهمم',
        status: 'مقبول',
        date: '2023-09-25',
        details: 'دعم لشراء دراجة متحركة وأجهزة مساعدة لابني من أصحاب الهمم.',
        interviewUrl: 'https://webex.com/meet/sarah',
        interviewDate: '2023-09-28T10:00',
        attachments: ['تقرير_طبي.pdf']
    }
];

// Elements
const navLinks = document.querySelectorAll('.nav-links li');
const views = document.querySelectorAll('.view-section');
const aidForm = document.getElementById('aid-form');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toast-msg');

const myRequestsTable = document.querySelector('#my-requests-table tbody');
const adminRequestsTable = document.querySelector('#admin-requests-table tbody');

// Modal Elements
const modal = document.getElementById('admin-modal');
const closeBtn = document.querySelector('.close-btn');
const modalStatus = document.getElementById('modal-status');
const interviewGroup = document.getElementById('interview-group');
const saveAssesmentBtn = document.getElementById('save-assessment');

let currentEditingId = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Initial Render
    renderEmployeeTable();
    renderAdminTable();
});

// Dynamic File Handling State
const baseRequirements = [
    { id: 'emp-passport', label: 'صورة الجواز' },
    { id: 'emp-id-doc', label: 'صورة الهوية' },
    { id: 'emp-visa', label: 'صورة الإقامة (إذا كان غير مواطن)', optional: true }
];

const childRequirements = [
    { id: 'child-passport', label: 'صورة جواز وإقامة الابن (إن لزم)' },
    { id: 'child-id', label: 'الهوية الإماراتية للابن (إن لزم)' }
];

const docRequirements = {
    'إيجار سكن': [
        { id: 'rent-contract', label: 'عقد الإيجار (يجب أن يكون موثقاً)' }
    ],
    'أصحاب الهمم': [
        ...childRequirements,
        { id: 'pod-proof', label: 'صورة سند أصحاب الهمم أو تقرير طبي للطالب' }
    ],
    'علاج': [
        { id: 'medical-report', label: 'تقرير طبي حديث (لا يقل عن شهر)' }
    ],
    'دراسية': [
        ...childRequirements,
        { id: 'school-fees', label: 'فاتورة الرسوم الدراسية' }
    ],
    'مالية': [
        { id: 'bank-statement', label: 'كشف حساب بنكي (اختياري)', optional: true }
    ],
    'أخرى': [
        { id: 'other-docs', label: 'مستندات داعمة للطلب' }
    ]
};

const aidTypeSelect = document.getElementById('aid-type');
const attachmentsSection = document.getElementById('attachments-section');
const dynamicAttachmentsContainer = document.getElementById('dynamic-attachments-container');

if (aidTypeSelect) {
    aidTypeSelect.addEventListener('change', (e) => {
        const type = e.target.value;
        const specificReqs = docRequirements[type] || [];
        const reqs = [...baseRequirements, ...specificReqs];

        if (reqs.length > 0) {
            attachmentsSection.style.display = 'block';
            dynamicAttachmentsContainer.innerHTML = reqs.map(req => `
                <div class="form-group">
                    <label style="font-size:0.9rem">${req.label} ${req.optional ? '' : '<span style="color:var(--danger)">*</span>'}</label>
                    <div class="file-upload-wrapper" style="margin-top:0.3rem">
                        <input type="file" id="attach-${req.id}" class="file-input dynamic-file" accept=".pdf,.jpg,.jpeg,.png" ${req.optional ? '' : 'required'}>
                        <label for="attach-${req.id}" class="file-label" style="padding: 0.8rem; flex-direction: row; font-size: 0.85rem; justify-content:flex-start;">
                            <ion-icon name="document-attach-outline" style="font-size: 1.4rem; margin-left: 0.5rem;"></ion-icon>
                            <span id="text-attach-${req.id}">اختر ملفاً...</span>
                        </label>
                    </div>
                </div>
            `).join('');

            // Attach listeners to new inputs to update label text with chosen filename
            document.querySelectorAll('.dynamic-file').forEach(input => {
                input.addEventListener('change', (ev) => {
                    const textSpan = document.getElementById('text-' + ev.target.id);
                    if (ev.target.files.length > 0) {
                        textSpan.textContent = ev.target.files[0].name;
                        textSpan.style.color = 'var(--primary)';
                        textSpan.style.fontWeight = 'bold';
                    } else {
                        textSpan.textContent = 'اختر ملفاً...';
                        textSpan.style.color = 'var(--text-muted)';
                        textSpan.style.fontWeight = 'normal';
                    }
                });
            });
        } else {
            attachmentsSection.style.display = 'none';
            dynamicAttachmentsContainer.innerHTML = '';
        }
    });
}

// Navigation Logic (View Switching)
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        // Active Nav Toggle
        navLinks.forEach(l => l.classList.remove('active'));
        const clickedLink = e.currentTarget;
        clickedLink.classList.add('active');

        // View Toggle
        const targetView = clickedLink.getAttribute('data-view');

        // Hide all views first
        views.forEach(v => {
            v.style.display = 'none';
            v.classList.remove('active');
        });

        // Show target View with animation trigger
        const activeView = document.getElementById(targetView);
        if (activeView) {
            activeView.style.display = 'block';
            setTimeout(() => {
                activeView.classList.add('active');
            }, 10);
        }

        // UX: Change User Info block for role simulation
        const roleSpan = document.querySelector('.user-role');
        const nameSpan = document.querySelector('.user-name');
        const userImg = document.querySelector('.user-info img');

        if (clickedLink.classList.contains('admin-link')) {
            roleSpan.textContent = 'مدير النظام (لجنة)';
            nameSpan.textContent = 'عبدالله';
            userImg.src = "https://ui-avatars.com/api/?name=لجنة&background=00A859&color=fff&rounded=true";
            renderAdminTable();
        } else {
            roleSpan.textContent = 'موظف';
            nameSpan.textContent = 'ياسر';
            userImg.src = "https://ui-avatars.com/api/?name=موظف&background=0f3d61&color=fff&rounded=true";
            renderEmployeeTable();
        }
    });
});

// Form Submission (Employee)
aidForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Generate Random 4-digit ID
    const newId = `REQ-${Math.floor(Math.random() * 9000) + 1000}`;

    // Collect dynamic files
    const dynamicFiles = document.querySelectorAll('.dynamic-file');
    const uploadedAttachments = [];
    dynamicFiles.forEach(input => {
        if (input.files && input.files.length > 0) {
            uploadedAttachments.push(input.files[0].name);
        }
    });

    const newReq = {
        id: newId,
        empId: document.getElementById('emp-id').value,
        name: document.getElementById('emp-name').value,
        type: document.getElementById('aid-type').value,
        status: 'تم الاستلام',
        date: new Date().toISOString().split('T')[0],
        details: document.getElementById('aid-details').value,
        interviewUrl: '',
        interviewDate: '',
        attachments: [...uploadedAttachments]
    };

    // Reset attachments
    if (attachmentsSection) {
        attachmentsSection.style.display = 'none';
        dynamicAttachmentsContainer.innerHTML = '';
    }

    // Add to state
    requests.unshift(newReq);

    showToast('تم تقديم طلبك بنجاح! سيتم إشعارك بحالة الطلب.');
    aidForm.reset();
    renderEmployeeTable();

    // Automatically switch to track view
    document.querySelector('[data-view="employee-track"]').click();
});

// Admin Modal Display Logic
modalStatus.addEventListener('change', (e) => {
    if (e.target.value === 'مقابلة محددة') {
        interviewGroup.style.display = 'block';
        // Add required to inputs
        document.getElementById('modal-webex').required = true;
        document.getElementById('modal-date').required = true;
    } else {
        interviewGroup.style.display = 'none';
        document.getElementById('modal-webex').required = false;
        document.getElementById('modal-date').required = false;
        document.getElementById('modal-webex').value = '';
        document.getElementById('modal-date').value = '';
    }
});

closeBtn.addEventListener('click', closeModal);
window.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

function closeModal() {
    modal.classList.remove('show');
}

// Updating Request (Admin Action)
saveAssesmentBtn.addEventListener('click', () => {
    const req = requests.find(r => r.id === currentEditingId);
    if (req) {
        const newStatus = modalStatus.value;
        const webex = document.getElementById('modal-webex').value;
        const dateVal = document.getElementById('modal-date').value;

        if (newStatus === 'مقابلة محددة' && (!webex || !dateVal)) {
            alert('يرجى تعبئة رابط المقابلة والتاريخ');
            return;
        }

        req.status = newStatus;
        if (req.status === 'مقابلة محددة') {
            req.interviewUrl = webex;
            req.interviewDate = dateVal;
        } else {
            req.interviewUrl = '';
            req.interviewDate = '';
        }

        showToast(`تم تحديث حالة الطلب ${req.id} بنجاح`);
        closeModal();
        renderAdminTable();
        renderEmployeeTable(); // Keep views synchronized
    }
});

// Utility Functions
function getStatusBadge(status) {
    let cls = 'status-default';
    if (status === 'مقبول') cls = 'status-approved';
    else if (status === 'مرفوض') cls = 'status-rejected';
    else if (status === 'مقابلة محددة') cls = 'status-interview';
    else if (status === 'قيد الدراسة') cls = 'status-processing';
    else if (status === 'تم الاستلام') cls = 'status-pending';

    return `<span class="badge ${cls}">${status}</span>`;
}

function formatDate(dateString) {
    if (!dateString) return '-';
    // Handle simple yyyy-mm-dd
    if (dateString.length <= 10) return dateString;

    const date = new Date(dateString);
    if (isNaN(date)) return dateString;
    return new Intl.DateTimeFormat('ar-SA', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    }).format(date);
}

function renderEmployeeTable() {
    myRequestsTable.innerHTML = '';

    if (requests.length === 0) {
        myRequestsTable.innerHTML = `<tr><td colspan="5" style="text-align:center">لا توجد طلبات سابقة</td></tr>`;
        return;
    }

    requests.forEach(req => {
        let interviewDetails = '-';
        if (req.status === 'مقابلة محددة' && req.interviewUrl) {
            interviewDetails = `
                <a href="${req.interviewUrl}" target="_blank" class="text-accent" style="text-decoration:none; font-weight:bold;">
                    <ion-icon name="videocam-outline"></ion-icon> حضور المقابلة
                </a>
                <br>
                <small style="color:var(--text-muted)">${formatDate(req.interviewDate)}</small>
            `;
        } else if (req.status === 'مقبول') {
            interviewDetails = '<span style="color:var(--success); font-weight:bold"><ion-icon name="checkmark-done-outline"></ion-icon> تمت الموافقة على الدعم</span>';
        } else if (req.status === 'مرفوض') {
            interviewDetails = '<span style="color:var(--danger)"><ion-icon name="close-circle-outline"></ion-icon> نعتذر، لم يتم قبول الطلب</span>';
        }

        const attachmentsIcon = req.attachments && req.attachments.length > 0
            ? `<ion-icon name="attach-outline" style="font-size:1.2rem; color:var(--text-muted); vertical-align:middle;" title="يوجد مرفقات"></ion-icon>`
            : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${req.id}</strong> ${attachmentsIcon}</td>
            <td>${req.type}</td>
            <td>${formatDate(req.date)}</td>
            <td>${getStatusBadge(req.status)}</td>
            <td>${interviewDetails}</td>
        `;
        myRequestsTable.appendChild(tr);
    });
}

function renderAdminTable() {
    adminRequestsTable.innerHTML = '';

    if (requests.length === 0) {
        adminRequestsTable.innerHTML = `<tr><td colspan="6" style="text-align:center">لا توجد طلبات واردة</td></tr>`;
        return;
    }

    requests.forEach(req => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${req.id}</strong></td>
            <td>${req.name}</td>
            <td>${req.empId}</td>
            <td>${req.type}</td>
            <td>${getStatusBadge(req.status)}</td>
            <td>
                <button class="btn btn-outline btn-sm" onclick="openAdminModal('${req.id}')">
                    <ion-icon name="options-outline"></ion-icon> تقييم
                </button>
            </td>
        `;
        adminRequestsTable.appendChild(tr);
    });
}

// Global modal trigger logic
window.openAdminModal = function (id) {
    const req = requests.find(r => r.id === id);
    if (req) {
        currentEditingId = id;
        document.getElementById('modal-req-id').textContent = req.id;
        document.getElementById('modal-name').textContent = req.name;
        document.getElementById('modal-desc').textContent = req.details;
        document.getElementById('modal-status').value = req.status;

        const modalAttachments = document.getElementById('modal-attachments');
        if (req.attachments && req.attachments.length > 0) {
            modalAttachments.innerHTML = req.attachments.map(a => `
                <a href="javascript:void(0)" class="attachment-pill" onclick="alert('جاري محاكاة تحميل/عرض المرفق: ${a}')">
                    <ion-icon name="attach-outline"></ion-icon> ${a}
                </a>
            `).join('');
        } else {
            modalAttachments.innerHTML = '<span style="color:var(--text-muted); font-size:0.9rem">لا توجد مرفقات</span>';
        }

        if (req.status === 'مقابلة محددة') {
            interviewGroup.style.display = 'block';
            document.getElementById('modal-webex').value = req.interviewUrl || '';
            document.getElementById('modal-date').value = req.interviewDate || '';
        } else {
            interviewGroup.style.display = 'none';
        }

        modal.classList.add('show');
    }
}

let toastTimeout;
function showToast(msg) {
    clearTimeout(toastTimeout);
    toastMsg.textContent = msg;
    toast.classList.add('show');
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}
