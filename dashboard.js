// Auth guard: require sign-in before viewing dashboard
const userEmail = localStorage.getItem("gg_educore_user");
if (!userEmail) {
  window.location.href = "index.html#signin";
}

document.getElementById("userEmailLabel").textContent = userEmail || "Member";

document.getElementById("signOutBtn")?.addEventListener("click", () => {
  localStorage.removeItem("gg_educore_user");
  window.location.href = "index.html";
});

const views = {
  overview: {
    title: "Overview",
    tableTitle: "Recent GG Educore Activity",
    headers: ["Module", "Item", "Batch / Org", "Status"],
    rows: [
      ["LMS", "Full-Stack Web Cohort", "QIS College", "Active"],
      ["Labs", "AI & Python Assessment", "Batch 2026-A", "Completed"],
      ["CRM", "Campus Partnership Enquiry", "TechVedhu", "Pending Review"],
      ["Certs", "Cloud Foundations Credential", "120 Learners", "Issued"]
    ]
  },
  lms: {
    title: "LMS & Courses",
    tableTitle: "Active Courses & Cohorts",
    headers: ["Course", "Instructor", "Enrolled", "Completion"],
    rows: [
      ["Full-Stack Engineering", "Erugoni Chinna Gopi", "420", "92%"],
      ["Applied AI & ML", "Grohit Varma Dandu", "380", "89%"],
      ["Cloud & DevOps", "Faculty Team", "290", "95%"]
    ]
  },
  people: {
    title: "People & Learners",
    tableTitle: "Learners & Faculty Directory",
    headers: ["Name", "Role", "Institution", "Status"],
    rows: [
      ["Dandu Grohit Varma", "Learner", "QIS College of Engineering", "Active"],
      ["Erugoni Chinna Gopi", "Lead Mentor", "GG Educore", "Active"],
      ["Ananya Sharma", "Learner", "Apex Labs", "Active"]
    ]
  },
  crm: {
    title: "CRM & Enquiries",
    tableTitle: "Institutional & Demo Enquiries",
    headers: ["Contact", "Organization", "Type", "Status"],
    rows: [
      ["Dandu Grohit Varma", "QIS College of Engineering", "Demo", "Pending"],
      ["Bala Krishnan", "TechVedhu", "Partnership", "Approved"]
    ]
  },
  labs: {
    title: "Labs & Assessments",
    tableTitle: "Hands-On Lab Submissions",
    headers: ["Lab", "Cohort", "Avg Score", "Status"],
    rows: [
      ["REST API & Security Lab", "Batch 2026-A", "91%", "Graded"],
      ["Responsive UI Challenge", "Batch 2026-B", "94%", "Graded"]
    ]
  },
  certs: {
    title: "Certifications",
    tableTitle: "Issued GG Educore Credentials",
    headers: ["Credential", "Recipients", "Issued Date", "Verification"],
    rows: [
      ["GG Educore Full-Stack", "310", "Dec 2026", "Verified"],
      ["GG Educore AI Foundations", "245", "Dec 2026", "Verified"]
    ]
  }
};

function renderView(key) {
  const v = views[key] || views.overview;
  document.getElementById("viewTitle").textContent = v.title;
  document.getElementById("tableTitle").textContent = v.tableTitle;
  document.getElementById("tableHead").innerHTML = `<tr>${v.headers.map((h) => `<th>${h}</th>`).join("")}</tr>`;
  document.getElementById("tableBody").innerHTML = v.rows
    .map(
      (r) =>
        `<tr>${r
          .map((cell, idx) =>
            idx === r.length - 1 ? `<td><span class="status-pill">${cell}</span></td>` : `<td>${cell}</td>`
          )
          .join("")}</tr>`
    )
    .join("");
}

const navButtons = document.querySelectorAll("#dashNav button");
navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderView(btn.dataset.view);
  });
});

// Open specific tab if ?view= is passed
const params = new URLSearchParams(window.location.search);
const initialView = params.get("view") || "overview";
const matchingBtn = document.querySelector(`#dashNav button[data-view="${initialView}"]`);
if (matchingBtn) {
  navButtons.forEach((b) => b.classList.remove("active"));
  matchingBtn.classList.add("active");
}
renderView(initialView);
