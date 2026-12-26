const suiteData = {
  educore: {
    title: "GG Educore — Learning Management System (LMS)",
    desc: "Deliver structured courses, video lessons, and interactive study paths for students, colleges, and corporate teams.",
    bullets: [
      "Interactive course builder & module tracking",
      "Self-paced & instructor-led learning paths",
      "Seamless access across web and mobile"
    ]
  },
  crm: {
    title: "Live Cohorts & Mentorship",
    desc: "Connect learners directly with industry mentors through live sessions, doubt-clearing rooms, and guided workshops.",
    bullets: [
      "Scheduled live classes & attendance tracking",
      "1-on-1 & group mentorship sessions",
      "Recorded session library for revision"
    ]
  },
  hrm: {
    title: "Campus & Batch Management",
    desc: "Manage student batches, faculty assignments, and institutional departments from one unified dashboard.",
    bullets: [
      "Automated student & batch onboarding",
      "Role-based access for admins, faculty & learners",
      "Department-wise progress & engagement reports"
    ]
  },
  cloud: {
    title: "Assessments & Hands-On Labs",
    desc: "Evaluate real skills with automated quizzes, coding labs, and project submissions.",
    bullets: [
      "Timed tests, assignments & rubric grading",
      "Practical project-based skill verification",
      "Instant feedback & scorecards"
    ]
  },
  finance: {
    title: "Verified Certifications",
    desc: "Issue tamper-proof, industry-recognized certificates upon course and project completion.",
    bullets: [
      "Automated certificate generation",
      "Unique verification IDs for employers",
      "Shareable digital credentials"
    ]
  },
  ai: {
    title: "AI Skill Analytics",
    desc: "Identify skill gaps early and recommend personalized learning paths powered by GG Educore Intelligence.",
    bullets: [
      "Real-time learner performance telemetry",
      "Placement-readiness & skill-gap insights",
      "Custom reports for institutions & recruiters"
    ]
  }
};

// Suite tabs
const tabs = document.querySelectorAll(".suite-tab");
const suiteTitle = document.getElementById("suiteTitle");
const suiteDesc = document.getElementById("suiteDesc");
const suiteBullets = document.getElementById("suiteBullets");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const item = suiteData[tab.dataset.tab];
    suiteTitle.textContent = item.title;
    suiteDesc.textContent = item.desc;
    suiteBullets.innerHTML = item.bullets.map((b) => `<li>${b}</li>`).join("");
  });
});

// Mobile menu
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const mobileNav = document.getElementById("mobileNav");
mobileMenuBtn?.addEventListener("click", () => {
  mobileNav.classList.toggle("open");
});

mobileNav?.querySelectorAll("a, button").forEach((el) => {
  el.addEventListener("click", () => mobileNav.classList.remove("open"));
});

// Demo modal
const demoModal = document.getElementById("demoModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const demoForm = document.getElementById("demoForm");
const formSuccess = document.getElementById("formSuccess");

const demoTypeSelect = document.getElementById("demoType");

document.querySelectorAll(".open-demo-modal").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (demoTypeSelect && btn.dataset.type) {
      demoTypeSelect.value = btn.dataset.type;
    }
    demoModal.classList.add("open");
    demoModal.setAttribute("aria-hidden", "false");
  });
});

closeModalBtn?.addEventListener("click", () => {
  demoModal.classList.remove("open");
  demoModal.setAttribute("aria-hidden", "true");
});

demoModal?.addEventListener("click", (e) => {
  if (e.target === demoModal) {
    demoModal.classList.remove("open");
    demoModal.setAttribute("aria-hidden", "true");
  }
});

async function submitInquiryForm(formEl, statusEl, defaultBtnText) {
  const typeSelect = formEl.querySelector("select");
  const [nameInput, emailInput, companyInput] = formEl.querySelectorAll("input");
  const messageInput = formEl.querySelector("textarea");
  const submitBtn = formEl.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";
  statusEl.style.display = "none";

  try {
    const res = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: typeSelect ? typeSelect.value : "demo",
        name: nameInput.value,
        email: emailInput.value,
        company: companyInput.value,
        message: messageInput ? messageInput.value : ""
      })
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error("Backend server is not running. Start it with 'npm start' and open http://localhost:3000");
    }
    if (!res.ok) throw new Error(data.error || "Submission failed");
    statusEl.style.color = "var(--accent-2)";
    statusEl.textContent = data.message;
    statusEl.style.display = "block";
    formEl.reset();
  } catch (err) {
    statusEl.style.color = "#f87171";
    statusEl.textContent = err.message;
    statusEl.style.display = "block";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = defaultBtnText;
  }
}

demoForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  submitInquiryForm(demoForm, formSuccess, "Submit Request");
});

const contactForm = document.getElementById("contactForm");
const contactSuccess = document.getElementById("contactSuccess");
contactForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  submitInquiryForm(contactForm, contactSuccess, "Submit Enquiry");
});

// Scroll-reveal animations across all sections & cards
const revealTargets = document.querySelectorAll(
  "section, .hero-card, .cap-card, .value-card, .quote-card, .pricing-card, .suite-panel"
);
revealTargets.forEach((el) => el.classList.add("reveal"));

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);

revealTargets.forEach((el) => observer.observe(el));

// Sign-in gate for LMS, Labs, Certifications, CRM & People
const signInModal = document.getElementById("signInModal");
const closeSignInBtn = document.getElementById("closeSignInBtn");
const signInForm = document.getElementById("signInForm");
let targetDashboardView = "overview";

document.querySelectorAll(".require-signin").forEach((tile) => {
  tile.addEventListener("click", (e) => {
    e.preventDefault();
    targetDashboardView = tile.dataset.view || "overview";
    const existingUser = localStorage.getItem("gg_educore_user");
    if (existingUser) {
      window.location.href = `dashboard.html?view=${encodeURIComponent(targetDashboardView)}`;
      return;
    }
    signInModal.classList.add("open");
    signInModal.setAttribute("aria-hidden", "false");
  });
});

closeSignInBtn?.addEventListener("click", () => {
  signInModal.classList.remove("open");
  signInModal.setAttribute("aria-hidden", "true");
});

signInModal?.addEventListener("click", (e) => {
  if (e.target === signInModal) {
    signInModal.classList.remove("open");
    signInModal.setAttribute("aria-hidden", "true");
  }
});

signInForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("signInEmail").value.trim();
  if (!email) return;
  localStorage.setItem("gg_educore_user", email);
  window.location.href = `dashboard.html?view=${encodeURIComponent(targetDashboardView)}`;
});
